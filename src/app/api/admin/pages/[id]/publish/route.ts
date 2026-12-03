import { and, asc, eq, ne, sql } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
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
import {
  pageDraftKey,
  publicPagePath,
  snapshotSection,
  validatePageDraft,
} from "@/lib/admin/pages";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const actionSchema = z.object({
  action: z.enum(["publish", "unpublish"]),
});

function parsePageId(raw: string) {
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function trimSectionRevisions(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  sectionId: number,
) {
  await tx.execute(sql`
    DELETE FROM section_revisions
    WHERE section_id = ${sectionId}
      AND id NOT IN (
        SELECT id FROM section_revisions
        WHERE section_id = ${sectionId}
        ORDER BY id DESC
        LIMIT 10
      )
  `);
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/admin/pages/[id]/publish">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const pageId = parsePageId((await context.params).id);
  if (!pageId) return jsonError(400, "invalid_id", "Invalid page.");
  const parsedAction = actionSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsedAction.success) {
    return jsonError(400, "invalid_action", "Choose publish or unpublish.");
  }

  const [page] = await db
    .select()
    .from(pages)
    .where(eq(pages.id, pageId))
    .limit(1);
  if (!page) return jsonError(404, "not_found", "Page not found.");

  if (parsedAction.data.action === "unpublish") {
    if (!page.published) return Response.json({ ok: true });
    await db.transaction(async (tx) => {
      await tx
        .update(pages)
        .set({ published: false })
        .where(eq(pages.id, pageId));
      await tx.insert(auditLog).values({
        adminId: access.identity.userId,
        action: "update",
        entity: "page",
        entityId: String(pageId),
        diff: {
          before: { slug: page.slug, locale: page.locale, published: true },
          after: { slug: page.slug, locale: page.locale, published: false },
        },
      });
    });
    revalidateTag(`page:${page.locale}:${page.slug}`, { expire: 0 });
    revalidateTag(`page:${page.locale}:home`, { expire: 0 });
    revalidatePath(publicPagePath(page.locale, page.slug));
    revalidatePath(publicPagePath(page.locale, "home"));
    return Response.json({ ok: true, published: false });
  }

  const [draft] = await db
    .select()
    .from(adminDrafts)
    .where(eq(adminDrafts.draftKey, pageDraftKey(pageId)))
    .limit(1);
  if (!draft) {
    return jsonError(409, "no_draft", "Save a draft before publishing.");
  }

  const validation = validatePageDraft(draft.payload);
  if (!validation.data) {
    return Response.json(
      {
        ok: false,
        code: "invalid_draft",
        message: "The draft has invalid section fields.",
        issues: validation.issues,
      },
      { status: 422 },
    );
  }
  const pageDraft = validation.data;
  const [duplicate] = await db
    .select({ id: pages.id })
    .from(pages)
    .where(
      and(
        eq(pages.slug, pageDraft.slug),
        eq(pages.locale, page.locale),
        ne(pages.id, pageId),
      ),
    )
    .limit(1);
  if (duplicate) {
    return jsonError(409, "slug_exists", "This slug is already used in this language.");
  }

  const liveSections = await db
    .select()
    .from(sections)
    .where(eq(sections.pageId, pageId))
    .orderBy(asc(sections.sortOrder), asc(sections.id));
  const liveById = new Map(liveSections.map((section) => [section.id, section]));
  const submittedSectionIds = pageDraft.sections
    .map((section) => section.id)
    .filter((id): id is number => id !== null);
  if (
    new Set(submittedSectionIds).size !== submittedSectionIds.length ||
    submittedSectionIds.some((id) => !liveById.has(id))
  ) {
    return jsonError(
      400,
      "invalid_sections",
      "The draft contains a duplicate or unrelated section.",
    );
  }
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx
      .update(pages)
      .set({
        slug: pageDraft.slug,
        title: pageDraft.title,
        seoTitle: pageDraft.seoTitle,
        seoDescription: pageDraft.seoDescription,
        ogImageUrl: pageDraft.ogImageUrl,
        published: true,
        deletedAt: null,
      })
      .where(eq(pages.id, pageId));

    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "update",
      entity: "page",
      entityId: String(pageId),
      diff: {
        before: {
          slug: page.slug,
          title: page.title,
          seoTitle: page.seoTitle,
          seoDescription: page.seoDescription,
          ogImageUrl: page.ogImageUrl,
          published: page.published,
          deletedAt: page.deletedAt,
        },
        after: {
          ...pageDraft,
          published: true,
          deletedAt: null,
        },
      },
    });

    const submittedIds = new Set<number>();
    for (const draftSection of pageDraft.sections) {
      const deletedAt = draftSection.deleted ? now : null;
      if (draftSection.id === null) {
        const [created] = await tx
          .insert(sections)
          .values({
            pageId,
            type: draftSection.type,
            sortOrder: draftSection.sortOrder,
            visible: draftSection.visible,
            deletedAt,
            content: draftSection.content,
            updatedAt: now,
          })
          .returning();
        const snapshot = snapshotSection(created);
        await tx.insert(sectionRevisions).values({
          sectionId: created.id,
          snapshot,
          action: "created",
          createdBy: access.identity.userId,
        });
        await tx.insert(auditLog).values({
          adminId: access.identity.userId,
          action: "create",
          entity: "section",
          entityId: String(created.id),
          diff: { before: null, after: snapshot },
        });
        await trimSectionRevisions(tx, created.id);
        continue;
      }

      const current = liveById.get(draftSection.id);
      if (!current) {
        throw new Error("A draft section does not belong to this page.");
      }
      submittedIds.add(current.id);
      const before = snapshotSection(current);
      const after = {
        id: current.id,
        type: draftSection.type,
        sortOrder: draftSection.sortOrder,
        visible: draftSection.visible,
        deleted: draftSection.deleted,
        content: draftSection.content,
      };
      if (JSON.stringify(before) === JSON.stringify(after)) continue;

      await tx.insert(sectionRevisions).values({
        sectionId: current.id,
        snapshot: before,
        action: draftSection.deleted ? "deleted" : "before_update",
        createdBy: access.identity.userId,
      });
      await tx
        .update(sections)
        .set({
          type: draftSection.type,
          sortOrder: draftSection.sortOrder,
          visible: draftSection.visible,
          deletedAt,
          content: draftSection.content,
          updatedAt: now,
        })
        .where(eq(sections.id, current.id));
      await tx.insert(auditLog).values({
        adminId: access.identity.userId,
        action: draftSection.deleted ? "delete" : "update",
        entity: "section",
        entityId: String(current.id),
        diff: { before, after },
      });
      await trimSectionRevisions(tx, current.id);
    }

    for (const current of liveSections) {
      if (submittedIds.has(current.id) || current.deletedAt) continue;
      const before = snapshotSection(current);
      const after = { ...before, deleted: true };
      await tx.insert(sectionRevisions).values({
        sectionId: current.id,
        snapshot: before,
        action: "deleted",
        createdBy: access.identity.userId,
      });
      await tx
        .update(sections)
        .set({ deletedAt: now, updatedAt: now })
        .where(eq(sections.id, current.id));
      await tx.insert(auditLog).values({
        adminId: access.identity.userId,
        action: "delete",
        entity: "section",
        entityId: String(current.id),
        diff: { before, after },
      });
      await trimSectionRevisions(tx, current.id);
    }

    await tx.delete(adminDrafts).where(eq(adminDrafts.draftKey, pageDraftKey(pageId)));
  });

  for (const slug of new Set([page.slug, pageDraft.slug, "home"])) {
    revalidateTag(`page:${page.locale}:${slug}`, { expire: 0 });
    revalidatePath(publicPagePath(page.locale, slug));
  }

  return Response.json({ ok: true, published: true });
}
