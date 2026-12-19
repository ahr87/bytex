import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { after, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { addons, events, leads, plans, siteSettings } from "@/db/schema";
import { normalizeIraqiPhone } from "@/lib/analytics/core";
import {
  getAnalyticsRequestContext,
  getMetaRequestData,
  isSameOriginRequest,
  consumeRequestRateLimit,
} from "@/lib/analytics/server";
import { sendLeadAlertWithRetry } from "@/lib/analytics/lead-alerts";
import { sendMetaConversionsEvent } from "@/lib/analytics/meta";

const quoteRequestSchema = z.object({
  locale: z.enum(["ar", "en"]).default("ar"),
  name: z.string().trim().min(2).max(120),
  businessType: z.string().trim().min(1).max(100),
  phone: z
    .string()
    .trim()
    .min(8)
    .max(24)
    .regex(/^[0-9٠-٩۰-۹+() -]+$/u)
    .refine((value) => normalizeIraqiPhone(value) !== null),
  productsCount: z.number().int().min(0).max(100_000),
  currentChannel: z.string().trim().min(1).max(100),
  desiredDate: z
    .string()
    .trim()
    .optional()
    .refine((value) => !value || isCalendarDate(value)),
  planSlug: z.string().trim().min(1).max(80),
  consent: z.literal(true),
  addons: z
    .array(
      z.object({
        id: z.number().int().positive(),
        quantity: z.number().int().min(1).max(1000),
      }),
    )
    .max(20)
    .default([]),
  website: z.string().max(200).optional().default(""),
  formStartedAt: z.number().int().positive(),
  utmSource: z.string().trim().max(120).nullable().optional(),
  utmMedium: z.string().trim().max(120).nullable().optional(),
  utmCampaign: z.string().trim().max(120).nullable().optional(),
  fbp: z.string().max(512).optional(),
  fbc: z.string().max(512).optional(),
});

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function collectUtm(
  url: URL,
  input: {
    utmSource?: string | null;
    utmMedium?: string | null;
    utmCampaign?: string | null;
  },
) {
  const allowedKeys = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ];
  const utm: Record<string, string> = {};

  for (const key of allowedKeys) {
    const provided =
      key === "utm_source"
        ? input.utmSource
        : key === "utm_medium"
          ? input.utmMedium
          : key === "utm_campaign"
            ? input.utmCampaign
            : undefined;
    const value = (provided || url.searchParams.get(key))?.trim();
    if (value) utm[key] = value.slice(0, 200);
  }

  return Object.keys(utm).length ? utm : null;
}

function getSourcePage(request: Request, locale: "ar" | "en") {
  const origin = request.headers.get("origin");
  const fallback = locale === "en" ? "/en" : "/";
  const referer = request.headers.get("referer");
  if (!origin || !referer) return fallback;
  try {
    const source = new URL(referer);
    if (source.origin !== new URL(origin).origin) return fallback;
    if (
      source.pathname === "/admin" ||
      source.pathname.startsWith("/admin/") ||
      source.pathname === "/api" ||
      source.pathname.startsWith("/api/")
    ) {
      return fallback;
    }
    return source.pathname.slice(0, 500);
  } catch {
    return fallback;
  }
}

function getRequestOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin ? new URL(origin).origin : new URL(request.url).origin;
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, code: "invalid_origin" },
      { status: 403 },
    );
  }

  const rateLimit = await consumeRequestRateLimit({
    request,
    scope: "lead_submit",
    limit: 5,
    windowSeconds: 60 * 60,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { ok: false, code: "rate_limited" },
      { status: 429, headers: { "retry-after": "3600" } },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 16_384) {
    return NextResponse.json({ ok: false, code: "too_large" }, { status: 413 });
  }
  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > 16_384) {
    return NextResponse.json({ ok: false, code: "too_large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  if (
    typeof body === "object" &&
    body !== null &&
    "website" in body &&
    typeof body.website === "string" &&
    body.website.trim()
  ) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const parsed = quoteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const input = parsed.data;
  const fillTimeMs = Date.now() - input.formStartedAt;
  if (fillTimeMs < 2500 || fillTimeMs > 30 * 60 * 1000) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  const normalizedPhone = normalizeIraqiPhone(input.phone);
  if (!normalizedPhone) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const [plan] = await db
    .select()
    .from(plans)
    .where(and(eq(plans.slug, input.planSlug), eq(plans.visible, true)))
    .limit(1);

  if (!plan) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const addonIds = input.addons.map((selection) => selection.id);
  if (new Set(addonIds).size !== addonIds.length) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const selectedAddons = addonIds.length
    ? await db
        .select()
        .from(addons)
        .where(and(inArray(addons.id, addonIds), eq(addons.visible, true)))
    : [];

  if (selectedAddons.length !== addonIds.length) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const addonTotal = input.addons.reduce((total, selection) => {
    const addon = selectedAddons.find((item) => item.id === selection.id);
    return total + (addon?.priceIqd ?? 0) * selection.quantity;
  }, 0);
  const estimatedTotalIqd = plan.setupPriceIqd + addonTotal;

  if (
    !Number.isSafeInteger(estimatedTotalIqd) ||
    estimatedTotalIqd > 2_147_483_647
  ) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const notes = input.addons
    .map((selection) => {
      const addon = selectedAddons.find((item) => item.id === selection.id);
      const name =
        input.locale === "en" && addon?.nameEn ? addon.nameEn : addon?.name;
      return name ? `${name} × ${selection.quantity}` : "";
    })
    .filter(Boolean)
    .join(input.locale === "en" ? ", " : "، ");
  const pageUrl = new URL(request.url);
  const sourcePage = getSourcePage(request, input.locale);
  const utm = collectUtm(pageUrl, input);
  const context = getAnalyticsRequestContext(request, new Date(), {
    utmSource: input.utmSource,
    utmMedium: input.utmMedium,
    utmCampaign: input.utmCampaign,
  });
  const eventId = randomUUID();
  const origin = getRequestOrigin(request);
  const createdAt = await db.transaction(async (tx) => {
    const [lead] = await tx
      .insert(leads)
      .values({
        name: input.name,
        businessType: input.businessType,
        phone: normalizedPhone,
        productsCount: input.productsCount,
        currentChannel: input.currentChannel,
        desiredDate: input.desiredDate || null,
        planSlug: plan.slug,
        estimatedTotalIqd,
        sourcePage,
        utm,
        notes,
      })
      .returning({ createdAt: leads.createdAt });

    await tx.insert(events).values({
      eventId,
      type: "quote_submitted",
      path: sourcePage,
      locale: input.locale,
      referrer: context.referrerHost,
      utm,
      utmSource: context.utmSource,
      utmMedium: context.utmMedium,
      utmCampaign: context.utmCampaign,
      deviceClass: context.deviceClass,
      country: context.country,
      visitorHash: context.visitorHash,
      consented: context.consented,
      sessionId: context.visitorHash,
    });
    return lead?.createdAt ?? new Date();
  });

  const alertLead = {
    name: input.name,
    phone: normalizedPhone,
    plan: input.locale === "en" && plan.nameEn ? plan.nameEn : plan.name,
    locale: input.locale,
    source: sourcePage,
    utm,
    createdAt,
  } as const;
  after(async () => {
    try {
      const [settings] = await db
        .select({
          pixelId: siteSettings.metaPixelId,
          leadAlertEmail: siteSettings.leadAlertEmail,
        })
        .from(siteSettings)
        .where(eq(siteSettings.id, 1))
        .limit(1);
      if (settings?.leadAlertEmail) {
        await sendLeadAlertWithRetry(alertLead, settings.leadAlertEmail);
      }
      if (context.consented && process.env.META_PIXEL_ACCESS_TOKEN) {
        await sendMetaConversionsEvent({
          pixelId: settings?.pixelId,
          eventName: "quote_submitted",
          eventId,
          path: sourcePage,
          siteOrigin: origin,
          visitorHash: context.visitorHash,
          phone: normalizedPhone,
          marketingAllowed: context.consented,
          ...getMetaRequestData(request, {
            fbp: input.fbp,
            fbc: input.fbc,
          }),
        });
      }
    } catch {
      console.error("Post-lead delivery failed.");
    }
  });

  return NextResponse.json(
    { ok: true, estimatedTotalIqd, eventId },
    { status: 201 },
  );
}
