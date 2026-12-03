import "server-only";

import { z } from "zod";
import { sectionTypes } from "@/lib/content/types";
import { sectionContentSchemas } from "@/lib/content/section-schemas";

export const pageDraftSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(200),
  seoTitle: z.string().max(200).nullable(),
  seoDescription: z.string().max(500).nullable(),
  ogImageUrl: z.string().max(2048).nullable(),
  sections: z
    .array(
      z.object({
        id: z.number().int().positive().nullable(),
        type: z.enum(sectionTypes),
        sortOrder: z.number().int().min(0).max(10000),
        visible: z.boolean(),
        deleted: z.boolean().default(false),
        content: z.record(z.string(), z.unknown()),
      }),
    )
    .max(80),
});

export const createPageSchema = z.object({
  slug: pageDraftSchema.shape.slug,
  title: pageDraftSchema.shape.title,
  locale: z.enum(["ar", "en"]),
});

export function validatePageDraft(input: unknown) {
  const parsed = pageDraftSchema.safeParse(input);
  if (!parsed.success) {
    return { data: null, issues: parsed.error.issues };
  }

  const issues: Array<{ path: string; message: string }> = [];
  const sections = parsed.data.sections.map((section, index) => {
    const sectionResult = sectionContentSchemas[section.type].safeParse(
      section.content,
    );
    if (!sectionResult.success) {
      for (const issue of sectionResult.error.issues) {
        issues.push({
          path: `sections.${index}.content${issue.path.length ? `.${issue.path.join(".")}` : ""}`,
          message: issue.message,
        });
      }
      return section;
    }
    return {
      ...section,
      content: sectionResult.data as Record<string, unknown>,
    };
  });

  return {
    data: issues.length ? null : { ...parsed.data, sections },
    issues,
  };
}

export function pageDraftKey(pageId: number) {
  return `page:${pageId}`;
}

export function snapshotSection(section: {
  id: number;
  type: string;
  sortOrder: number;
  visible: boolean;
  deletedAt: Date | null;
  content: Record<string, unknown>;
}) {
  return {
    id: section.id,
    type: section.type,
    sortOrder: section.sortOrder,
    visible: section.visible,
    deleted: Boolean(section.deletedAt),
    content: section.content,
  };
}

export function publicPagePath(locale: "ar" | "en", slug: string) {
  if (locale === "en") return slug === "home" ? "/en" : `/en/${slug}`;
  return slug === "home" ? "/" : `/${slug}`;
}
