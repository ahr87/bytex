import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { addons, events, leads, plans } from "@/db/schema";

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
    .refine(isIraqiMobileNumber),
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
  website: z.string().max(0).optional(),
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

function collectUtm(url: URL) {
  const allowedKeys = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ];
  const utm: Record<string, string> = {};

  for (const key of allowedKeys) {
    const value = url.searchParams.get(key)?.trim();
    if (value) utm[key] = value.slice(0, 200);
  }

  return Object.keys(utm).length ? utm : null;
}

function normalizePhone(phone: string) {
  return phone.replace(/[٠-٩۰-۹]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
  });
}

function isIraqiMobileNumber(phone: string) {
  const normalized = normalizePhone(phone).replace(/[\s()+-]/g, "");
  return /^(?:964|0)?7[0-9]{9}$/u.test(normalized);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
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
  const url = new URL(request.url);
  const utm = collectUtm(url);
  const sessionId = randomUUID();

  await db.transaction(async (tx) => {
    await tx.insert(leads).values({
      name: input.name,
      businessType: input.businessType,
      phone: normalizePhone(input.phone),
      productsCount: input.productsCount,
      currentChannel: input.currentChannel,
      desiredDate: input.desiredDate || null,
      planSlug: plan.slug,
      estimatedTotalIqd,
      sourcePage: input.locale === "en" ? "/en/contact" : "/contact",
      utm,
      notes,
    });

    await tx.insert(events).values({
      type: "quote_submit",
      path: input.locale === "en" ? "/en/contact" : "/contact",
      referrer: null,
      utm,
      sessionId,
    });
  });

  return NextResponse.json({ ok: true, estimatedTotalIqd }, { status: 201 });
}
