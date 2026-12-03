import "server-only";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  adminDrafts,
  pages,
  portfolioItems,
  sections,
  siteSettings,
  testimonials,
} from "@/db/schema";

export type AssetUsage = {
  kind: string;
  id: string;
  label: string;
  locale?: string;
};

export function normalizeAssetPath(value: string) {
  try {
    const pathname = new URL(value, "https://asset.local").pathname;
    return decodeURIComponent(pathname).replace(/\/+$/, "");
  } catch {
    return value.split("?")[0].replace(/\/+$/, "");
  }
}

function collectStrings(value: unknown, visit: (text: string) => void) {
  if (typeof value === "string") {
    visit(value);
  } else if (Array.isArray(value)) {
    value.forEach((item) => collectStrings(item, visit));
  } else if (value && typeof value === "object") {
    Object.values(value as Record<string, unknown>).forEach((item) =>
      collectStrings(item, visit),
    );
  }
}

export async function getAssetUsageIndex(urls: string[]) {
  const targetPaths = new Set(urls.map(normalizeAssetPath));
  const usage = new Map<string, AssetUsage[]>(
    [...targetPaths].map((url) => [url, []]),
  );
  if (!targetPaths.size) return usage;

  const [
    pageRows,
    sectionRows,
    portfolioRows,
    testimonialRows,
    draftRows,
    [settings],
  ] = await Promise.all([
    db
      .select({
        id: pages.id,
        slug: pages.slug,
        title: pages.title,
        locale: pages.locale,
        ogImageUrl: pages.ogImageUrl,
      })
      .from(pages),
    db
      .select({ id: sections.id, pageId: sections.pageId, content: sections.content })
      .from(sections),
    db
      .select({
        id: portfolioItems.id,
        title: portfolioItems.title,
        locale: portfolioItems.locale,
        coverImageUrl: portfolioItems.coverImageUrl,
        gallery: portfolioItems.gallery,
      })
      .from(portfolioItems),
    db
      .select({
        id: testimonials.id,
        name: testimonials.name,
        locale: testimonials.locale,
        avatarUrl: testimonials.avatarUrl,
      })
      .from(testimonials),
    db.select().from(adminDrafts),
    db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1),
  ]);
  const pageById = new Map(pageRows.map((page) => [page.id, page]));
  const sources: Array<{
    usage: AssetUsage;
    values: unknown;
  }> = [
    ...pageRows.map((page) => ({
      usage: {
        kind: "page",
        id: String(page.id),
        label: page.title || page.slug,
        locale: page.locale,
      },
      values: page.ogImageUrl,
    })),
    ...sectionRows.map((section) => {
      const parent = pageById.get(section.pageId);
      return {
        usage: {
          kind: "section",
          id: String(section.id),
          label: `${parent?.title || parent?.slug || `Page ${section.pageId}`} · section ${section.id}`,
          ...(parent?.locale ? { locale: parent.locale } : {}),
        },
        values: section.content,
      };
    }),
    ...portfolioRows.map((item) => ({
      usage: {
        kind: "portfolio",
        id: String(item.id),
        label: item.title,
        locale: item.locale,
      },
      values: [item.coverImageUrl, item.gallery],
    })),
    ...testimonialRows.map((item) => ({
      usage: {
        kind: "testimonial",
        id: String(item.id),
        label: item.name,
        locale: item.locale,
      },
      values: item.avatarUrl,
    })),
    ...draftRows.map((draft) => ({
      usage: {
        kind: "draft",
        id: draft.entityId ?? draft.draftKey,
        label: `${draft.entityType} · ${draft.entityId ?? draft.draftKey}`,
        ...(draft.locale ? { locale: draft.locale } : {}),
      },
      values: draft.payload,
    })),
    ...(settings
      ? [
          {
            usage: {
              kind: "site settings",
              id: "1",
              label: "Site settings",
            },
            values: [settings.ogImageUrl, settings.ogImageUrlEn],
          },
        ]
      : []),
  ];

  for (const source of sources) {
    const found = new Set<string>();
    collectStrings(source.values, (text) => {
      const normalized = normalizeAssetPath(text);
      if (targetPaths.has(normalized)) found.add(normalized);
    });
    for (const url of found) usage.get(url)?.push(source.usage);
  }
  return usage;
}

export async function getAssetUsage(url: string) {
  const index = await getAssetUsageIndex([url]);
  return index.get(normalizeAssetPath(url)) ?? [];
}
