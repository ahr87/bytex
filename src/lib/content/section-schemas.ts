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

const bentoItemSchema = itemSchema.extend({
  variant: z
    .enum(["showcase", "speed", "ads", "security", "report"])
    .optional(),
  image_url: z.string().startsWith("/").optional(),
  image_alt: z.string().optional(),
});

export const sectionContentSchemas = {
  hero: z.object({
    headline: z.string().min(1),
    headlineParts: z
      .array(
        z.object({
          text: z.string().min(1),
          highlight: z.boolean().optional(),
        }),
      )
      .optional(),
    subline: z.string().min(1),
    badgeText: z.string().min(1).optional(),
    circleBadgeText: z.string().min(1).optional(),
    primaryCta: linkSchema,
    secondaryCta: linkSchema,
    highlights: z.array(z.string().min(1)).optional(),
    image_url: z.string().startsWith("/").optional(),
    image_alt: z.string().optional(),
    menuLabel: z.string().min(1).optional(),
    menuOpenLabel: z.string().min(1).optional(),
    menuCloseLabel: z.string().min(1).optional(),
    mobileCtaText: z.string().min(1).optional(),
    mobileMenuLinks: z.array(linkSchema).length(4).optional(),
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
    navLabel: z.string().min(1).optional(),
    eyebrow: z.string().min(1).optional(),
    items: z.array(bentoItemSchema),
  }),
  process_steps: z.object({
    title: z.string().min(1),
    navLabel: z.string().min(1).optional(),
    steps: z.array(itemSchema),
  }),
  pricing: z.object({
    title: z.string().min(1),
    navLabel: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    setupLabel: z.string().min(1),
    monthlyLabel: z.string().min(1),
    annualLabel: z.string().min(1),
    currencyLabel: z.string().min(1),
    featuresLabel: z.string().min(1),
    monthlyToggleLabel: z.string().min(1).optional(),
    annualToggleLabel: z.string().min(1).optional(),
    monthlyPeriodLabel: z.string().min(1).optional(),
    annualPeriodLabel: z.string().min(1).optional(),
    planCtaLabel: z.string().min(1).optional(),
    foundingNote: z.string().min(1).optional(),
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
    tryLabel: z.string().min(1).optional(),
    chooseLabel: z.string().min(1).optional(),
    startingLabel: z.string().min(1).optional(),
  }),
  testimonials: z.object({
    title: z.string().min(1),
  }),
  faq: z.object({
    title: z.string().min(1),
    navLabel: z.string().min(1).optional(),
  }),
  cta_band: z.object({
    title: z.string().min(1),
    description: z.string().min(1).optional(),
    cta: linkSchema,
    supportHours: z.string().min(1).optional(),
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
  benefits_marquee: z.object({
    items: z.array(z.string().min(1)).min(1),
  }),
  tech_stack: z.object({
    title: z.string().min(1),
    navLabel: z.string().min(1).optional(),
    eyebrow: z.string().min(1).optional(),
    items: z
      .array(
        z.object({
          icon: z.enum([
            "cloudflare",
            "nextjs",
            "react",
            "typescript",
            "postgresql",
            "meta",
            "github",
            "docker",
          ]),
          label: z.string().min(1),
        }),
      )
      .length(8),
    terminalTitle: z.string().min(1),
    terminalLines: z.array(z.string().min(1)).min(1),
  }),
  security: z.object({
    title: z.string().min(1),
    navLabel: z.string().min(1).optional(),
    eyebrow: z.string().min(1).optional(),
    image_url: z.string().startsWith("/"),
    image_alt: z.string().min(1),
    protections: z.array(
      z.object({
        risk: z.string().min(1),
        response: z.string().min(1),
      }),
    ),
    commitments: z.array(z.string().min(1)),
  }),
} satisfies Record<SectionType, z.ZodType>;

export function parseSectionContent(type: SectionType, content: unknown) {
  return sectionContentSchemas[type].parse(content);
}
