import { randomUUID } from "node:crypto";
import { after, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { events, sellerLeads, siteSettings } from "@/db/schema";
import { calculateProfit } from "@/lib/profit-calculator";
import { normalizeIraqiPhone } from "@/lib/analytics/core";
import {
  consumeRequestRateLimit,
  getMetaRequestData,
  getAnalyticsRequestContext,
  isSameOriginRequest,
} from "@/lib/analytics/server";
import { sendMetaConversionsEvent } from "@/lib/analytics/meta";
import { missingRequiredTableError } from "@/lib/required-table-errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const calculatorSnapshotSchema = z
  .object({
    ordersSent: z.number().int().min(0).max(1_000_000),
    averagePriceIqd: z.number().finite().min(0).max(2_000_000_000),
    averageCostIqd: z.number().finite().min(0).max(2_000_000_000),
    deliveryPayer: z.enum(["customer", "seller"]),
    deliveryFeeIqd: z.number().finite().min(0).max(2_000_000_000),
    returnRatePercent: z.number().finite().min(0).max(50),
    returnFeeIqd: z.number().finite().min(0).max(2_000_000_000),
    adSpend: z.number().finite().min(0).max(1_000_000_000),
    adCurrency: z.enum(["IQD", "USD"]),
    usdRate: z.number().finite().min(0).max(100_000),
    otherCostsIqd: z.number().finite().min(0).max(2_000_000_000),
  })
  .strict();

const sellerLeadSchema = z
  .object({
    locale: z.enum(["ar", "en"]).default("ar"),
    name: z.string().trim().min(2).max(120),
    phone: z
      .string()
      .trim()
      .min(10)
      .max(24)
      .regex(/^[0-9٠-٩۰-۹+() -]+$/u)
      .refine((value) => normalizeIraqiPhone(value) !== null),
    page: z.string().trim().min(1).max(250),
    ordersRange: z.enum(["under_100", "100_300", "300_1000", "over_1000"]),
    mainPain: z.enum([
      "order_tracking",
      "returns",
      "delivery_reconciliation",
      "inventory",
      "profit_visibility",
    ]),
    calculatorSnapshot: calculatorSnapshotSchema,
    utmSource: z.string().trim().max(120).nullable().optional(),
    utmCampaign: z.string().trim().max(120).nullable().optional(),
    utmContent: z.string().trim().max(120).nullable().optional(),
    fbp: z.string().max(512).optional(),
    fbc: z.string().max(512).optional(),
    consent: z.literal(true),
    website: z.string().max(200).optional().default(""),
    formStartedAt: z.number().int().positive(),
  })
  .strict();

function getRequestOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin ? new URL(origin).origin : new URL(request.url).origin;
}

function cleanOptional(value: string | null | undefined) {
  const normalized = value?.trim();
  return normalized ? normalized.slice(0, 120) : null;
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
    scope: "seller_lead_submit",
    limit: 5,
    windowSeconds: 60,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { ok: false, code: "rate_limited" },
      { status: 429, headers: { "retry-after": "60" } },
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
    return NextResponse.json(
      { ok: true, eventId: null },
      { status: 201 },
    );
  }

  const parsed = sellerLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const input = parsed.data;
  const formAge = Date.now() - input.formStartedAt;
  if (formAge < 2500 || formAge > 30 * 60 * 1000) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const normalizedPhone = normalizeIraqiPhone(input.phone);
  if (!normalizedPhone) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  let results;
  try {
    results = calculateProfit(input.calculatorSnapshot);
  } catch {
    return NextResponse.json(
      { ok: false, code: "invalid_calculation" },
      { status: 400 },
    );
  }

  const eventId = randomUUID();
  const path = input.locale === "en" ? "/en/profit" : "/profit";
  const context = getAnalyticsRequestContext(request, new Date(), {
    utmSource: input.utmSource,
    utmCampaign: input.utmCampaign,
  });
  const utmSource = cleanOptional(input.utmSource);
  const utmCampaign = cleanOptional(input.utmCampaign);
  const utmContent = cleanOptional(input.utmContent);
  const utm = {
    ...(utmSource ? { utm_source: utmSource } : {}),
    ...(utmCampaign ? { utm_campaign: utmCampaign } : {}),
    ...(utmContent ? { utm_content: utmContent } : {}),
  };
  const origin = getRequestOrigin(request);

  try {
    await db.transaction(async (tx) => {
      await tx.insert(sellerLeads).values({
        name: input.name,
        phone: `+${normalizedPhone}`,
        page: input.page,
        ordersRange: input.ordersRange,
        mainPain: input.mainPain,
        calculatorSnapshot: {
          inputs: input.calculatorSnapshot,
          results,
        },
        utmSource,
        utmCampaign,
        utmContent,
      });

      await tx.insert(events).values({
        eventId,
        type: "seller_lead_submitted",
        path,
        locale: input.locale,
        referrer: context.referrerHost,
        utm: Object.keys(utm).length ? utm : null,
        utmSource: context.utmSource,
        utmCampaign: context.utmCampaign,
        deviceClass: context.deviceClass,
        country: context.country,
        visitorHash: context.visitorHash,
        consented: context.consented,
        sessionId: context.visitorHash,
      });
    });
  } catch (error) {
    const requiredTableError = missingRequiredTableError(
      "Seller lead capture",
      error,
    );
    if (requiredTableError) {
      console.error(requiredTableError.message);
      return NextResponse.json(
        { ok: false, code: "unavailable" },
        { status: 503 },
      );
    }
    throw error;
  }

  if (context.consented && process.env.META_PIXEL_ACCESS_TOKEN) {
    after(async () => {
      try {
        const [settings] = await db
          .select({ pixelId: siteSettings.metaPixelId })
          .from(siteSettings)
          .where(eq(siteSettings.id, 1))
          .limit(1);
        await sendMetaConversionsEvent({
          pixelId: settings?.pixelId,
          eventName: "seller_lead_submitted",
          eventId,
          path,
          siteOrigin: origin,
          visitorHash: context.visitorHash,
          phone: normalizedPhone,
          marketingAllowed: context.consented,
          ...getMetaRequestData(request, {
            fbp: input.fbp,
            fbc: input.fbc,
          }),
        });
      } catch {
        console.error("Seller lead Meta delivery failed.");
      }
    });
  }

  return NextResponse.json({ ok: true, eventId }, { status: 201 });
}
