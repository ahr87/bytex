import { z } from "zod";
import type { SectionType } from "@/lib/content/types";

const linkSchema = z.object({
  text: z.string().min(1),
  href: z
    .string()
    .min(1)
    .refine(
      (href) =>
        href.startsWith("/") ||
        href.startsWith("#") ||
        href.startsWith("https://") ||
        href.startsWith("http://") ||
        href.startsWith("mailto:"),
      "Links must use a local path, anchor, HTTP(S), or mailto URL.",
    ),
});

const itemSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
});

export const sectionContentSchemas = {
  hero: z.object({
    headline: z.string().min(1),
    subline: z.string().min(1),
    primaryCta: linkSchema,
    secondaryCta: linkSchema,
    chatBubbles: z.array(z.string().min(1)).optional(),
    skipIntroLabel: z.string().min(1).optional(),
  }),
  story_scroll: z.object({
    title: z.string().min(1),
    paragraphs: z.array(z.string().min(1)),
    stages: z
      .array(
        z.object({
          title: z.string().min(1),
          messages: z.array(z.string().min(1)).optional(),
          storefrontLabel: z.string().min(1).optional(),
          notification: z.string().min(1).optional(),
          sourceLabel: z.string().min(1).optional(),
        }),
      )
      .length(4)
      .optional(),
  }),
  problem: z.object({
    title: z.string().min(1),
    items: z.array(z.string().min(1)),
  }),
  features_grid: z.object({
    title: z.string().min(1),
    items: z.array(itemSchema),
  }),
  why_bytex: z.object({
    title: z.string().min(1),
    items: z.array(itemSchema),
  }),
  process_steps: z.object({
    title: z.string().min(1),
    steps: z.array(itemSchema),
  }),
  pricing: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    setupLabel: z.string().min(1),
    monthlyLabel: z.string().min(1),
    annualLabel: z.string().min(1),
    currencyLabel: z.string().min(1),
    featuresLabel: z.string().min(1),
  }),
  quote_calculator: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    setupLabel: z.string().min(1),
    monthlyLabel: z.string().min(1),
    addonsLabel: z.string().min(1),
    currencyLabel: z.string().min(1),
    form: z
      .object({
        title: z.string().min(1),
        nameLabel: z.string().min(1),
        businessTypeLabel: z.string().min(1),
        businessTypeOptions: z.array(z.string().min(1)),
        phoneLabel: z.string().min(1),
        productsCountLabel: z.string().min(1),
        channelLabel: z.string().min(1),
        channelOptions: z.array(z.string().min(1)),
        desiredDateLabel: z.string().min(1),
        planLabel: z.string().min(1),
        addonsLabel: z.string().min(1),
        estimateLabel: z.string().min(1),
        consentLabel: z.string().min(1),
        privacyLinkText: z.string().min(1).optional(),
        submitLabel: z.string().min(1),
        submittingLabel: z.string().min(1),
        successTitle: z.string().min(1),
        successMessage: z.string().min(1),
        errorMessage: z.string().min(1),
        invalidMessage: z.string().min(1),
      })
      .optional(),
  }),
  portfolio: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    demoLabel: z.string().min(1),
  }),
  testimonials: z.object({
    title: z.string().min(1),
  }),
  faq: z.object({
    title: z.string().min(1),
  }),
  cta_band: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    cta: linkSchema,
  }),
  rich_text: z.object({
    title: z.string().min(1),
    body: z.string().min(1),
  }),
  stats: z.object({
    title: z.string().min(1),
    items: z.array(
      z.object({
        value: z.string().min(1),
        label: z.string().min(1),
      }),
    ),
  }),
  logos_marquee: z.object({
    title: z.string().min(1),
    items: z.array(z.string().min(1)),
  }),
} satisfies Record<SectionType, z.ZodType>;

export function parseSectionContent(type: SectionType, content: unknown) {
  return sectionContentSchemas[type].parse(content);
}
