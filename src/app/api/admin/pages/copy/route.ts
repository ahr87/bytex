import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { adminDrafts, auditLog, pages, sections } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import {
  pageDraftKey,
  snapshotSection,
  validatePageDraft,
} from "@/lib/admin/pages";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const copySchema = z.object({
  sourcePageId: z.number().int().positive(),
  targetLocale: z.enum(["ar", "en"]),
});

export async function POST(request: Request) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const parsed = copySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "invalid_copy", "Choose a source page and language.");
  }

  const [source] = await db
    .select()
    .from(pages)
    .where(eq(pages.id, parsed.data.sourcePageId))
    .limit(1);
  if (!source) return jsonError(404, "not_found", "Source page not found.");
  if (source.locale === parsed.data.targetLocale) {
    return jsonError(400, "same_locale", "Choose the other language.");
  }

  const [targetResult, [sourceDraft], sourceSections] = await Promise.all([
    db
      .select()
      .from(pages)
      .where(
        and(
          eq(pages.slug, source.slug),
          eq(pages.locale, parsed.data.targetLocale),
        ),
      )
      .limit(1),
    db
      .select()
      .from(adminDrafts)
      .where(eq(adminDrafts.draftKey, pageDraftKey(source.id)))
      .limit(1),
    db
      .select()
      .from(sections)
      .where(eq(sections.pageId, source.id))
      .orderBy(sections.sortOrder, sections.id),
  ]);

  const target = targetResult[0];
  const sourcePayload = sourceDraft?.payload ?? {
    slug: source.slug,
    title: source.title,
    seoTitle: source.seoTitle,
    seoDescription: source.seoDescription,
    ogImageUrl: source.ogImageUrl,
    sections: sourceSections.map(snapshotSection),
  };
  const sourceValidation = validatePageDraft(sourcePayload);
  if (!sourceValidation.data) {
    return jsonError(422, "invalid_source", "The source page has invalid content.");
  }

  const copyPayload = {
    ...sourceValidation.data,
    sections: sourceValidation.data.sections.map((section) => ({
      ...section,
      id: null,
    })),
  };
  const now = new Date();

  const targetPage = await db.transaction(async (tx) => {
    let targetPage = target;
    if (!targetPage) {
      const [created] = await tx
        .insert(pages)
        .values({
          slug: source.slug,
          locale: parsed.data.targetLocale,
          title: source.title,
          published: false,
        })
        .returning();
      targetPage = created;
      await tx.insert(auditLog).values({
        adminId: access.identity.userId,
        action: "create",
        entity: "page",
        entityId: String(created.id),
        diff: {
          before: null,
          after: {
            slug: created.slug,
            locale: created.locale,
            title: created.title,
          },
        },
      });
    }

    const draftKey = pageDraftKey(targetPage.id);
    const [previousDraft] = await tx
      .select({ payload: adminDrafts.payload })
      .from(adminDrafts)
      .where(eq(adminDrafts.draftKey, draftKey))
      .limit(1);
    await tx
      .insert(adminDrafts)
      .values({
        draftKey,
        entityType: "page",
        entityId: String(targetPage.id),
        locale: targetPage.locale,
        operation: "upsert",
        payload: copyPayload,
        updatedBy: access.identity.userId,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: adminDrafts.draftKey,
        set: {
          payload: copyPayload,
          updatedBy: access.identity.userId,
          updatedAt: now,
        },
      });
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: previousDraft ? "update" : "create",
      entity: "page_draft",
      entityId: String(targetPage.id),
      diff: { before: previousDraft?.payload ?? null, after: copyPayload },
    });

    return targetPage;
  });

  return Response.json({
    id: targetPage.id,
    locale: targetPage.locale,
    draftUpdatedAt: now.toISOString(),
  });
}
