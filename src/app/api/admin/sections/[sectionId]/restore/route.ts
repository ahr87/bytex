import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  adminDrafts,
  auditLog,
  pages,
  sectionRevisions,
  sections,
} from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { pageDraftKey, snapshotSection, validatePageDraft } from "@/lib/admin/pages";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const restoreSchema = z.object({ revisionId: z.number().int().positive() });

export async function POST(
  request: Request,
  context: RouteContext<"/api/admin/sections/[sectionId]/restore">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const sectionId = Number((await context.params).sectionId);
  if (!Number.isSafeInteger(sectionId) || sectionId < 1) {
    return jsonError(400, "invalid_id", "Invalid section.");
  }
  const body = restoreSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return jsonError(400, "invalid_revision", "Choose a valid revision.");
  }

  const [[section], [revision]] = await Promise.all([
    db.select().from(sections).where(eq(sections.id, sectionId)).limit(1),
    db
      .select()
      .from(sectionRevisions)
      .where(
        and(
          eq(sectionRevisions.id, body.data.revisionId),
          eq(sectionRevisions.sectionId, sectionId),
        ),
      )
      .limit(1),
  ]);
  if (!section || !revision) {
    return jsonError(404, "not_found", "Section or revision not found.");
  }

  const snapshot = revision.snapshot as {
    id?: number;
    type?: string;
    sortOrder?: number;
    visible?: boolean;
    deleted?: boolean;
    content?: Record<string, unknown>;
  };
  const [page] = await db
    .select()
    .from(pages)
    .where(eq(pages.id, section.pageId))
    .limit(1);
  if (!page) return jsonError(404, "not_found", "Page not found.");

  const [[savedDraft], liveSections] = await Promise.all([
    db
      .select()
      .from(adminDrafts)
      .where(eq(adminDrafts.draftKey, pageDraftKey(page.id)))
      .limit(1),
    db
      .select()
      .from(sections)
      .where(eq(sections.pageId, page.id))
      .orderBy(sections.sortOrder, sections.id),
  ]);
  const currentPayload = savedDraft?.payload ?? {
    slug: page.slug,
    title: page.title,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    ogImageUrl: page.ogImageUrl,
    sections: liveSections.map(snapshotSection),
  };
  const current = validatePageDraft(currentPayload);
  if (!current.data) {
    return jsonError(409, "invalid_draft", "Save or repair the page draft first.");
  }
  const currentDraft = current.data;

  const restoredSection = {
    id: section.id,
    type: snapshot.type,
    sortOrder: snapshot.sortOrder,
    visible: snapshot.visible,
    deleted: snapshot.deleted,
    content: snapshot.content,
  };
  const nextSections = currentDraft.sections.filter(
    (item) => item.id !== section.id,
  );
  nextSections.push(restoredSection as (typeof nextSections)[number]);
  nextSections.sort((left, right) => left.sortOrder - right.sortOrder);
  const payload = { ...currentDraft, sections: nextSections };
  const validation = validatePageDraft(payload);
  if (!validation.data) {
    return Response.json(
      {
        ok: false,
        code: "invalid_revision",
        message: "This version no longer matches the section schema.",
        issues: validation.issues,
      },
      { status: 422 },
    );
  }

  const draftKey = pageDraftKey(page.id);
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .insert(adminDrafts)
      .values({
        draftKey,
        entityType: "page",
        entityId: String(page.id),
        locale: page.locale,
        operation: "upsert",
        payload: validation.data as Record<string, unknown>,
        updatedBy: access.identity.userId,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: adminDrafts.draftKey,
        set: {
          payload: validation.data as Record<string, unknown>,
          updatedBy: access.identity.userId,
          updatedAt: now,
        },
      });
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "restore",
      entity: "section_draft",
      entityId: String(sectionId),
      diff: {
        before: currentDraft.sections.find((item) => item.id === sectionId) ?? null,
        after: restoredSection,
        revisionId: revision.id,
      },
    });
  });

  return Response.json({ ok: true, draftUpdatedAt: now.toISOString() });
}
