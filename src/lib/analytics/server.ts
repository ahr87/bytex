import "server-only";

import { createHash } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { admins, events, requestRateLimits } from "@/db/schema";
import { getAuth } from "@/lib/auth";
import {
  createDailyVisitorHash,
  createRateLimitKey,
  getDeviceClass,
  getReferrerHost,
  resolveClientIp,
  type AnalyticsEventName,
} from "./core";
import {
  readMetaAttributionCookies,
  sanitizeMetaCookie,
} from "./meta-cookies";

const consentCookieName = "bytex_marketing_consent";

export type AnalyticsRequestContext = {
  visitorHash: string;
  referrerHost: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  deviceClass: ReturnType<typeof getDeviceClass>;
  country: string | null;
  consented: boolean;
};

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be configured for analytics.");
  }
  return secret;
}

export function isSameOriginRequest(request: Request) {
  const originHeader = request.headers.get("origin");
  if (!originHeader) return false;

  let origin: URL;
  try {
    origin = new URL(originHeader);
  } catch {
    return false;
  }

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const host = forwardedHost || request.headers.get("host");
  const forwardedProtocol = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const protocol = forwardedProtocol
    ? `${forwardedProtocol.replace(/:$/u, "")}:`
    : new URL(request.url).protocol;

  return Boolean(host && origin.host === host && origin.protocol === protocol);
}

export async function requestIsSignedInAdmin(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  if (
    !/(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=/u.test(cookieHeader)
  ) {
    return false;
  }
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session) return false;
  const [admin] = await db
    .select({ userId: admins.userId })
    .from(admins)
    .where(eq(admins.userId, session.user.id))
    .limit(1);
  return Boolean(admin);
}

function getUtm(
  request: Request,
  provided?: {
    utmSource?: string | null;
    utmMedium?: string | null;
    utmCampaign?: string | null;
  },
) {
  const url = new URL(request.url);
  const read = (key: string, supplied?: string | null) => {
    if (supplied?.trim()) return supplied.trim().slice(0, 120);
    const value = url.searchParams.get(key)?.trim();
    return value ? value.slice(0, 120) : null;
  };
  return {
    utmSource: read("utm_source", provided?.utmSource),
    utmMedium: read("utm_medium", provided?.utmMedium),
    utmCampaign: read("utm_campaign", provided?.utmCampaign),
  };
}

export function getAnalyticsRequestContext(
  request: Request,
  now = new Date(),
  providedUtm?: {
    utmSource?: string | null;
    utmMedium?: string | null;
    utmCampaign?: string | null;
  },
): AnalyticsRequestContext {
  const headers = request.headers;
  const userAgent = headers.get("user-agent")?.slice(0, 1024) ?? "";
  const ipAddress = resolveClientIp(headers) ?? "unknown";
  const countryHeader =
    headers.get("cf-ipcountry") ??
    headers.get("x-vercel-ip-country") ??
    headers.get("x-country-code");
  const country =
    countryHeader && /^[a-z]{2}$/iu.test(countryHeader.trim())
      ? countryHeader.trim().toUpperCase()
      : null;
  const consented = isMetaTrackingAllowed(request);

  return {
    visitorHash: createDailyVisitorHash(
      ipAddress,
      userAgent,
      now,
      getSessionSecret(),
    ),
    referrerHost: getReferrerHost(headers.get("referer")),
    ...getUtm(request, providedUtm),
    deviceClass: getDeviceClass(userAgent),
    country,
    consented,
  };
}

export async function recordAnalyticsEvent(input: {
  request: Request;
  eventId: string;
  eventName: AnalyticsEventName;
  path: string;
  locale: "ar" | "en";
  sectionId?: number | null;
  context?: AnalyticsRequestContext;
}) {
  const context = input.context ?? getAnalyticsRequestContext(input.request);
  const utm = {
    ...(context.utmSource ? { utm_source: context.utmSource } : {}),
    ...(context.utmMedium ? { utm_medium: context.utmMedium } : {}),
    ...(context.utmCampaign ? { utm_campaign: context.utmCampaign } : {}),
  };

  await db
    .insert(events)
    .values({
      eventId: input.eventId,
      type: input.eventName,
      path: input.path,
      locale: input.locale,
      referrer: context.referrerHost,
      utm: Object.keys(utm).length ? utm : null,
      utmSource: context.utmSource,
      utmMedium: context.utmMedium,
      utmCampaign: context.utmCampaign,
      deviceClass: context.deviceClass,
      country: context.country,
      visitorHash: context.visitorHash,
      sectionId: input.sectionId ?? null,
      consented: context.consented,
      sessionId: context.visitorHash,
    })
    .onConflictDoNothing({ target: events.eventId });

  return context;
}

export async function consumeRequestRateLimit(input: {
  request: Request;
  scope: string;
  limit: number;
  windowSeconds: number;
  now?: Date;
}) {
  const ipAddress = resolveClientIp(input.request.headers) ?? "unknown";
  const now = input.now ?? new Date();
  const windowMs = input.windowSeconds * 1000;
  const windowKey = createRateLimitKey(
    ipAddress,
    input.scope,
    getSessionSecret(),
  );
  const expiresAt = new Date(now.getTime() + windowMs);

  const [row] = await db
    .insert(requestRateLimits)
    .values({ windowKey, requestCount: 1, expiresAt })
    .onConflictDoUpdate({
      target: requestRateLimits.windowKey,
      set: {
        requestCount: sql`CASE
          WHEN ${requestRateLimits.expiresAt} <= ${now} THEN 1
          ELSE ${requestRateLimits.requestCount} + 1
        END`,
        expiresAt: sql`CASE
          WHEN ${requestRateLimits.expiresAt} <= ${now} THEN ${expiresAt}
          ELSE ${requestRateLimits.expiresAt}
        END`,
      },
    })
    .returning({ requestCount: requestRateLimits.requestCount });

  return {
    allowed: (row?.requestCount ?? input.limit + 1) <= input.limit,
    remaining: Math.max(
      0,
      input.limit - (row?.requestCount ?? input.limit + 1),
    ),
  };
}

export function isMetaTrackingAllowed(request: Request) {
  return !(request.headers.get("cookie") ?? "")
    .split(";")
    .some((cookie) => cookie.trim() === `${consentCookieName}=rejected`);
}

export function getMetaRequestData(
  request: Request,
  providedCookies?: { fbp?: string; fbc?: string },
) {
  const cookies = readMetaAttributionCookies(
    request.headers.get("cookie") ?? "",
  );
  return {
    clientIpAddress: resolveClientIp(request.headers) ?? undefined,
    clientUserAgent: request.headers.get("user-agent")?.slice(0, 1024) || undefined,
    fbp: sanitizeMetaCookie(providedCookies?.fbp) ?? cookies.fbp,
    fbc: sanitizeMetaCookie(providedCookies?.fbc) ?? cookies.fbc,
  };
}

export function hashMetaUserField(value: string) {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

export async function hasEventIdForType(
  eventId: string,
  eventName: AnalyticsEventName,
) {
  const [event] = await db
    .select({ id: events.id })
    .from(events)
    .where(and(eq(events.eventId, eventId), eq(events.type, eventName)))
    .limit(1);
  return Boolean(event);
}
