import { unstable_cache } from "next/cache";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import {
  addons,
  faqs,
  pages,
  plans,
  portfolioItems,
  sections,
  siteSettings,
  testimonials,
} from "@/db/schema";
import { parseSectionContent } from "@/lib/content/section-schemas";
import type { SectionType } from "@/lib/content/types";
import {
  replaceLegacyLegalContent,
  replaceLegacyLegalDescription,
} from "@/lib/legal-content";
import {
  normalizeLegacyFaqAnswer,
  normalizeLegacyPlanFeatures,
  normalizeLegacySectionCopy,
} from "@/lib/content/launch-copy";
import type { SiteLocale } from "@/lib/site-locale";

const testimonialType = "testimonials" satisfies SectionType;

async function queryPage(slug: string, locale: SiteLocale) {
  const [page] = await db
    .select()
    .from(pages)
    .where(
      and(
        eq(pages.slug, slug),
        eq(pages.locale, locale),
        isNull(pages.deletedAt),
      ),
    )
    .limit(1);

  if (!page || !page.published) {
    return null;
  }

  const [pageSections, settings, navigation, homePage] = await Promise.all([
    db
      .select()
      .from(sections)
      .where(and(eq(sections.pageId, page.id), isNull(sections.deletedAt)))
      .orderBy(asc(sections.sortOrder), asc(sections.id)),
    db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1),
    db
      .select({
        slug: pages.slug,
        title: pages.title,
        sortOrder: pages.sortOrder,
      })
      .from(pages)
      .where(
        and(
          eq(pages.published, true),
          eq(pages.locale, locale),
          isNull(pages.deletedAt),
        ),
      )
      .orderBy(asc(pages.sortOrder)),
    db
      .select({ id: pages.id })
      .from(pages)
      .where(
        and(
          eq(pages.slug, "home"),
          eq(pages.locale, locale),
          isNull(pages.deletedAt),
        ),
      )
      .limit(1),
  ]);

  const homeSections =
    page.slug === "home"
      ? pageSections
      : homePage[0]
        ? await db
            .select()
            .from(sections)
            .where(
              and(
                eq(sections.pageId, homePage[0].id),
                inArray(sections.type, ["hero", "cta_band"]),
                isNull(sections.deletedAt),
              ),
            )
            .orderBy(asc(sections.sortOrder), asc(sections.id))
        : [];
  const visibleSections = pageSections.filter((section) => section.visible);
  const homeChrome = homeSections
    .filter((section) => section.visible)
    .map((section) => {
      const parsed = parseSectionContent(
        section.type,
        section.content,
      ) as Record<string, unknown>;
      return {
        ...section,
        content: normalizeLegacySectionCopy(
          locale,
          page.slug === "home" ? page.slug : "home",
          section.seedKey,
          parsed,
        ),
      };
    });
  const visibleTypes = new Set(visibleSections.map((section) => section.type));
  const [
    visiblePlans,
    visibleAddons,
    visibleFaqs,
    visiblePortfolio,
    visibleTestimonials,
  ] = await Promise.all([
    visibleTypes.has("pricing") || visibleTypes.has("quote_calculator")
      ? db
          .select()
          .from(plans)
          .where(eq(plans.visible, true))
          .orderBy(asc(plans.sortOrder))
      : Promise.resolve([]),
    visibleTypes.has("quote_calculator")
      ? db
          .select()
          .from(addons)
          .where(eq(addons.visible, true))
          .orderBy(asc(addons.sortOrder))
      : Promise.resolve([]),
    visibleTypes.has("faq")
      ? db
          .select()
          .from(faqs)
          .where(and(eq(faqs.visible, true), eq(faqs.locale, locale)))
          .orderBy(asc(faqs.sortOrder))
      : Promise.resolve([]),
    visibleTypes.has("portfolio")
      ? db
          .select()
          .from(portfolioItems)
          .where(
            and(
              eq(portfolioItems.visible, true),
              eq(portfolioItems.locale, locale),
            ),
          )
          .orderBy(asc(portfolioItems.sortOrder))
      : Promise.resolve([]),
    visibleTypes.has(testimonialType)
      ? db
          .select()
          .from(testimonials)
          .where(
            and(
              eq(testimonials.visible, true),
              eq(testimonials.locale, locale),
            ),
          )
          .orderBy(asc(testimonials.sortOrder))
      : Promise.resolve([]),
  ]);

  const parsedSections = visibleSections
    .filter(
      (section) =>
        section.type !== testimonialType || visibleTestimonials.length > 0,
    )
    .map((section) => {
      const parsed = parseSectionContent(
        section.type,
        section.content,
      ) as Record<string, unknown>;
      const legalContent =
        section.type === "rich_text" &&
        (page.slug === "privacy" || page.slug === "terms")
          ? replaceLegacyLegalContent(
              locale,
              page.slug,
              section.seedKey,
              parsed,
            )
          : parsed;
      const content = normalizeLegacySectionCopy(
        locale,
        page.slug,
        section.seedKey,
        legalContent,
      );
      return { ...section, content };
    });
  const lastUpdatedAt = pageSections.reduce<Date | null>((latest, section) => {
    return latest && latest > section.updatedAt ? latest : section.updatedAt;
  }, null);
  const legalSlug =
    page.slug === "privacy"
      ? "privacy"
      : page.slug === "terms"
        ? "terms"
        : null;
  const normalizedPage =
    legalSlug && page.seoDescription
      ? {
          ...page,
          seoDescription: replaceLegacyLegalDescription(
            locale,
            legalSlug,
            page.seoDescription,
          ),
        }
      : page;

  return {
    page: normalizedPage,
    lastUpdatedAt,
    locale,
    settings: settings[0]
      ? {
          ...settings[0],
          siteName:
            locale === "en"
              ? settings[0].siteName.split("|")[0]?.trim() ||
                settings[0].siteName
              : settings[0].siteName,
          defaultSeoTitle:
            locale === "en" && settings[0].defaultSeoTitleEn
              ? settings[0].defaultSeoTitleEn
              : settings[0].defaultSeoTitle,
          defaultSeoDescription:
            locale === "en" && settings[0].defaultSeoDescriptionEn
              ? settings[0].defaultSeoDescriptionEn
              : settings[0].defaultSeoDescription,
          ogImageUrl:
            locale === "en" && settings[0].ogImageUrlEn
              ? settings[0].ogImageUrlEn
              : settings[0].ogImageUrl,
          primaryCtaText:
            locale === "en" && settings[0].primaryCtaTextEn
              ? settings[0].primaryCtaTextEn
              : settings[0].primaryCtaText,
        }
      : null,
    navigation: navigation.filter((item) => item.slug !== "not-found"),
    sections: parsedSections,
    homeChrome,
    plans: visiblePlans.map((plan) => ({
      ...plan,
      name: locale === "en" && plan.nameEn ? plan.nameEn : plan.name,
      badge: locale === "en" && plan.badgeEn ? plan.badgeEn : plan.badge,
      features: normalizeLegacyPlanFeatures(
        locale,
        locale === "en" && plan.featuresEn.length
          ? plan.featuresEn
          : plan.features,
      ),
    })),
    addons: visibleAddons.map((addon) => ({
      ...addon,
      name: locale === "en" && addon.nameEn ? addon.nameEn : addon.name,
      unit: locale === "en" && addon.unitEn ? addon.unitEn : addon.unit,
    })),
    faqs: visibleFaqs.map((faq) => ({
      ...faq,
      answer: normalizeLegacyFaqAnswer(locale, faq.answer),
    })),
    portfolio: visiblePortfolio,
    testimonials: visibleTestimonials,
  };
}

export async function getPage(slug: string, locale: SiteLocale = "ar") {
  const data = await unstable_cache(
    () => queryPage(slug, locale),
    ["page-content", locale, slug],
    {
      revalidate: 3600,
      tags: [
        `page:${locale}:${slug}`,
        ...(slug === "home" ? [] : [`page:${locale}:home`]),
      ],
    },
  )();
  if (!data?.lastUpdatedAt) return data;

  const cachedLastUpdatedAt = data.lastUpdatedAt as Date | string;
  const lastUpdatedAt =
    cachedLastUpdatedAt instanceof Date
      ? cachedLastUpdatedAt
      : new Date(cachedLastUpdatedAt);
  return {
    ...data,
    lastUpdatedAt: Number.isNaN(lastUpdatedAt.getTime()) ? null : lastUpdatedAt,
  };
}
