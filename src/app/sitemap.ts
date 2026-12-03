import type { MetadataRoute } from "next";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db/client";
import { pages } from "@/db/schema";
import { localizedPagePath, type SiteLocale } from "@/lib/site-locale";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://bytexiq.com";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publishedPages = await db
    .select({ slug: pages.slug, locale: pages.locale })
    .from(pages)
    .where(and(eq(pages.published, true), ne(pages.slug, "not-found")));
  const slugs = [...new Set(publishedPages.map((page) => page.slug))];
  return slugs.flatMap((slug) => {
    const locales = publishedPages
      .filter((page) => page.slug === slug)
      .map((page) => page.locale as SiteLocale);
    return locales.map((locale) => ({
      url: new URL(localizedPagePath(slug, locale), siteUrl).toString(),
      alternates: {
        languages: {
          ar: new URL(localizedPagePath(slug, "ar"), siteUrl).toString(),
          en: new URL(localizedPagePath(slug, "en"), siteUrl).toString(),
          "x-default": new URL(
            localizedPagePath(slug, "ar"),
            siteUrl,
          ).toString(),
        },
      },
    }));
  });
}
