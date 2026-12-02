import { unstable_cache } from "next/cache";
import { asc, eq } from "drizzle-orm";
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

const testimonialType = "testimonials" satisfies SectionType;

async function queryPage(slug: string) {
  const [page] = await db
    .select()
    .from(pages)
    .where(eq(pages.slug, slug))
    .limit(1);

  if (!page || !page.published) {
    return null;
  }

  const [pageSections, settings, navigation] = await Promise.all([
    db
      .select()
      .from(sections)
      .where(eq(sections.pageId, page.id))
      .orderBy(asc(sections.sortOrder), asc(sections.id)),
    db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1),
    db
      .select({
        slug: pages.slug,
        title: pages.title,
        sortOrder: pages.sortOrder,
      })
      .from(pages)
      .where(eq(pages.published, true))
      .orderBy(asc(pages.sortOrder)),
  ]);

  const visibleSections = pageSections.filter((section) => section.visible);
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
          .where(eq(faqs.visible, true))
          .orderBy(asc(faqs.sortOrder))
      : Promise.resolve([]),
    visibleTypes.has("portfolio")
      ? db
          .select()
          .from(portfolioItems)
          .where(eq(portfolioItems.visible, true))
          .orderBy(asc(portfolioItems.sortOrder))
      : Promise.resolve([]),
    visibleTypes.has(testimonialType)
      ? db
          .select()
          .from(testimonials)
          .where(eq(testimonials.visible, true))
          .orderBy(asc(testimonials.sortOrder))
      : Promise.resolve([]),
  ]);

  const parsedSections = visibleSections
    .filter(
      (section) =>
        section.type !== testimonialType || visibleTestimonials.length > 0,
    )
    .map((section) => ({
      ...section,
      content: parseSectionContent(section.type, section.content) as Record<
        string,
        unknown
      >,
    }));

  return {
    page,
    settings: settings[0] ?? null,
    navigation: navigation.filter((item) => item.slug !== "not-found"),
    sections: parsedSections,
    plans: visiblePlans,
    addons: visibleAddons,
    faqs: visibleFaqs,
    portfolio: visiblePortfolio,
    testimonials: visibleTestimonials,
  };
}

export function getPage(slug: string) {
  return unstable_cache(() => queryPage(slug), ["page-content", slug], {
    revalidate: 3600,
    tags: [`page:${slug}`],
  })();
}
