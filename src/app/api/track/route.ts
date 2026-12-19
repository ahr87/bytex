import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import {
  analyticsEventNames,
  isIgnoredAnalyticsRequest,
  normalizeAnalyticsPath,
} from "@/lib/analytics/core";
import { sendMetaConversionsEvent } from "@/lib/analytics/meta";
import {
  consumeRequestRateLimit,
  getAnalyticsRequestContext,
  hasEventIdForType,
  isSameOriginRequest,
  recordAnalyticsEvent,
  requestIsSignedInAdmin,
  getMetaRequestData,
} from "@/lib/analytics/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const trackingSchema = z
  .object({
    eventName: z.enum(analyticsEventNames),
    eventId: z.string().uuid(),
    path: z.string().min(1).max(1000),
    locale: z.enum(["ar", "en"]).optional(),
    sectionId: z.number().int().positive().max(2_147_483_647).optional(),
    utmSource: z.string().trim().max(120).optional().nullable(),
    utmMedium: z.string().trim().max(120).optional().nullable(),
    utmCampaign: z.string().trim().max(120).optional().nullable(),
    fbp: z.string().max(512).optional(),
    fbc: z.string().max(512).optional(),
  })
  .strict();

function noContent() {
  return new Response(null, { status: 204 });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { ok: false, code: "invalid_origin" },
      { status: 403 },
    );
  }

  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    return Response.json(
      { ok: false, code: "invalid_content_type" },
      { status: 415 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 4096) {
    return Response.json({ ok: false, code: "too_large" }, { status: 413 });
  }
  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > 4096) {
    return Response.json({ ok: false, code: "too_large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ ok: false, code: "invalid_json" }, { status: 400 });
  }
  const parsed = trackingSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, code: "invalid_event" }, { status: 400 });
  }

  const path = normalizeAnalyticsPath(parsed.data.path);
  if (!path) {
    return Response.json({ ok: false, code: "invalid_path" }, { status: 400 });
  }

  const userAgent = request.headers.get("user-agent") ?? "";
  const isAdmin = await requestIsSignedInAdmin(request);
  if (
    isIgnoredAnalyticsRequest({
      path,
      userAgent,
      headers: request.headers,
      isAdmin,
    })
  ) {
    return noContent();
  }

  if (
    parsed.data.eventName === "cta_click" &&
    parsed.data.sectionId === undefined
  ) {
    return Response.json(
      { ok: false, code: "section_required" },
      { status: 400 },
    );
  }

  const rateLimit = await consumeRequestRateLimit({
    request,
    scope: "analytics",
    limit: 120,
    windowSeconds: 60,
  });
  if (!rateLimit.allowed) {
    return Response.json(
      { ok: false, code: "rate_limited" },
      { status: 429, headers: { "retry-after": "60" } },
    );
  }

  if (
    parsed.data.eventName === "quote_submitted" ||
    parsed.data.eventName === "seller_lead_submitted"
  ) {
    if (
      !(await hasEventIdForType(
        parsed.data.eventId,
        parsed.data.eventName,
      ))
    ) {
      return Response.json(
        { ok: false, code: "unverified_conversion" },
        { status: 400 },
      );
    }
    return noContent();
  }

  const locale =
    parsed.data.locale ??
    (path === "/en" || path.startsWith("/en/") ? "en" : "ar");
  const context = getAnalyticsRequestContext(request, new Date(), {
    utmSource: parsed.data.utmSource,
    utmMedium: parsed.data.utmMedium,
    utmCampaign: parsed.data.utmCampaign,
  });

  try {
    await recordAnalyticsEvent({
      request,
      eventId: parsed.data.eventId,
      eventName: parsed.data.eventName,
      path,
      locale,
      sectionId: parsed.data.sectionId,
      context,
    });
  } catch {
    console.error("Analytics event could not be stored.");
    return Response.json({ ok: false, code: "unavailable" }, { status: 503 });
  }

  const pixelEvent =
    parsed.data.eventName === "page_view" ||
    parsed.data.eventName === "whatsapp_click" ||
    parsed.data.eventName === "profit_calculator_used";
  if (pixelEvent && context.consented && process.env.META_PIXEL_ACCESS_TOKEN) {
    const origin = request.headers.get("origin");
    if (origin) {
      after(async () => {
        try {
          const [settings] = await db
            .select({ pixelId: siteSettings.metaPixelId })
            .from(siteSettings)
            .limit(1);
          await sendMetaConversionsEvent({
            pixelId: settings?.pixelId,
            eventName: parsed.data.eventName,
            eventId: parsed.data.eventId,
            path,
            siteOrigin: origin,
            visitorHash: context.visitorHash,
            marketingAllowed: context.consented,
            ...getMetaRequestData(request, {
              fbp: parsed.data.fbp,
              fbc: parsed.data.fbc,
            }),
          });
        } catch {
          console.error("Meta Conversions API delivery failed.");
        }
      });
    }
  }

  return noContent();
}
