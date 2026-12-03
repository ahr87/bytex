import { z } from "zod";

export const collectionNames = [
  "plans",
  "addons",
  "faqs",
  "portfolio",
  "testimonials",
] as const;
export type CollectionName = (typeof collectionNames)[number];

const planSchema = z.object({
  name: z.string().trim().min(1).max(140),
  nameEn: z.string().trim().max(140),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  setupPriceIqd: z.number().int().min(0).max(100_000_000),
  monthlyPriceIqd: z.number().int().min(0).max(100_000_000),
  annualPriceIqd: z.number().int().min(0).max(100_000_000),
  badge: z.string().trim().max(100).nullable(),
  badgeEn: z.string().trim().max(100).nullable(),
  features: z.array(z.string().trim().max(300)).max(40),
  featuresEn: z.array(z.string().trim().max(300)).max(40),
  highlighted: z.boolean(),
  visible: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});
const addonSchema = z.object({
  name: z.string().trim().min(1).max(140),
  nameEn: z.string().trim().max(140),
  priceIqd: z.number().int().min(0).max(100_000_000),
  unit: z.string().trim().max(100),
  unitEn: z.string().trim().max(100),
  visible: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});
const faqSchema = z.object({
  locale: z.enum(["ar", "en"]),
  question: z.string().trim().min(1).max(500),
  answer: z.string().trim().min(1).max(5000),
  visible: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});
const portfolioSchema = z.object({
  locale: z.enum(["ar", "en"]),
  title: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(120),
  coverImageUrl: z.string().trim().min(1).max(1000),
  gallery: z.array(z.string().trim().max(1000)).max(30),
  url: z.string().trim().max(1000).nullable(),
  isDemo: z.boolean(),
  visible: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});
const testimonialSchema = z.object({
  locale: z.enum(["ar", "en"]),
  name: z.string().trim().min(1).max(160),
  business: z.string().trim().max(160),
  quote: z.string().trim().min(1).max(5000),
  avatarUrl: z.string().trim().max(1000),
  visible: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});

export function isCollectionName(value: string): value is CollectionName {
  return collectionNames.includes(value as CollectionName);
}

export function parseCollectionPayload(
  collection: CollectionName,
  payload: unknown,
) {
  switch (collection) {
    case "plans":
      return planSchema.safeParse(payload);
    case "addons":
      return addonSchema.safeParse(payload);
    case "faqs":
      return faqSchema.safeParse(payload);
    case "portfolio":
      return portfolioSchema.safeParse(payload);
    case "testimonials":
      return testimonialSchema.safeParse(payload);
  }
}
