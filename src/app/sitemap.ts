import type { MetadataRoute } from "next";
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { auditLog, pages, sections } from "@/db/schema";
import { localizedPagePath, type SiteLocale } from "@/lib/site-locale";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://bytexiq.com";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const grouped = await db
    .select({
      slug: pages.slug,
      locale: pages.locale,
      sectionsUpdatedAt: sql<Date | null>`max(${sections.updatedAt})`,
      pageUpdatedAt: sql<Date | null>`max(${auditLog.createdAt})`,
    })
    .from(pages)
    .leftJoin(sections, eq(sections.pageId, pages.id))
    .leftJoin(
      auditLog,
      and(
        eq(auditLog.entity, "page"),
        eq(auditLog.entityId, sql`${pages.id}::text`),
      ),
    )
    .where(
      and(
        eq(pages.published, true),
        isNull(pages.deletedAt),
        ne(pages.slug, "not-found"),
      ),
    )
    .groupBy(pages.id);
  const slugs = [
    ...new Set(grouped.map((page) => page.slug).filter((slug) => slug !== "profit")),
  ];
  const contentPages = slugs.flatMap((slug) => {
    const locales = grouped.filter((page) => page.slug === slug);
    const languages = {
      ...(locales.some((page) => page.locale === "ar")
        ? { ar: new URL(localizedPagePath(slug, "ar"), siteUrl).toString() }
        : {}),
      ...(locales.some((page) => page.locale === "en")
        ? { en: new URL(localizedPagePath(slug, "en"), siteUrl).toString() }
        : {}),
      "x-default": new URL(localizedPagePath(slug, "ar"), siteUrl).toString(),
    };
    return locales.map((page) => {
      const updates = [page.sectionsUpdatedAt, page.pageUpdatedAt].filter(
        (date): date is Date => date instanceof Date,
      );
      const lastModified =
        updates.length > 0
          ? updates.reduce((latest, date) => (date > latest ? date : latest))
          : undefined;

      return {
        url: new URL(
          localizedPagePath(slug, page.locale as SiteLocale),
          siteUrl,
        ).toString(),
        ...(lastModified ? { lastModified } : {}),
        alternates: { languages },
      };
    });
  });
  const profitPaths = {
    ar: new URL(localizedPagePath("profit", "ar"), siteUrl).toString(),
    en: new URL(localizedPagePath("profit", "en"), siteUrl).toString(),
  };
  const profitAlternates = {
    ...profitPaths,
    "x-default": profitPaths.ar,
  };
  return [
    ...contentPages,
    ...(["ar", "en"] as const).map((locale) => ({
      url: profitPaths[locale],
      alternates: { languages: profitAlternates },
    })),
  ];
}
