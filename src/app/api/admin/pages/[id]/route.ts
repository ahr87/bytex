import { and, asc, eq, ne } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { db } from "@/db";
import { adminDrafts, auditLog, pages, sections } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import {
  pageDraftKey,
  validatePageDraft,
  publicPagePath,
} from "@/lib/admin/pages";
import {
  replaceLegacyLegalContent,
  replaceLegacyLegalDescription,
} from "@/lib/legal-content";
import { normalizeLegacySectionCopy } from "@/lib/content/launch-copy";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

function parsePageId(raw: string) {
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function GET(
  request: Request,
  context: RouteContext<"/api/admin/pages/[id]">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;

  const pageId = parsePageId((await context.params).id);
  if (!pageId) return jsonError(400, "invalid_id", "Invalid page.");

  const [[page], [savedDraft], liveSections] = await Promise.all([
    db.select().from(pages).where(eq(pages.id, pageId)).limit(1),
    db
      .select()
      .from(adminDrafts)
      .where(eq(adminDrafts.draftKey, pageDraftKey(pageId)))
      .limit(1),
    db
      .select()
      .from(sections)
      .where(eq(sections.pageId, pageId))
      .orderBy(asc(sections.sortOrder), asc(sections.id)),
  ]);

  if (!page) return jsonError(404, "not_found", "Page not found.");

  const legalSlug =
    page.slug === "privacy"
      ? "privacy"
      : page.slug === "terms"
        ? "terms"
        : null;
  const liveDraft = {
    slug: page.slug,
    title: page.title,
    seoTitle: page.seoTitle,
    seoDescription:
      legalSlug && page.seoDescription
        ? replaceLegacyLegalDescription(
            page.locale,
            legalSlug,
            page.seoDescription,
          )
        : page.seoDescription,
    ogImageUrl: page.ogImageUrl,
    sections: liveSections.map((section) => ({
      id: section.id,
      type: section.type,
      sortOrder: section.sortOrder,
      visible: section.visible,
      deleted: Boolean(section.deletedAt),
      content: (() => {
        const normalized = normalizeLegacySectionCopy(
          page.locale,
          page.slug,
          section.seedKey,
          section.content,
        );
        return legalSlug && section.type === "rich_text"
          ? replaceLegacyLegalContent(
              page.locale,
              legalSlug,
              section.seedKey,
              normalized,
            )
          : normalized;
      })(),
    })),
  };
  const savedPayload = savedDraft
    ? (savedDraft.payload as typeof liveDraft)
    : null;
  const draft = savedPayload
    ? {
        ...savedPayload,
        seoDescription:
          legalSlug && savedPayload.seoDescription
            ? replaceLegacyLegalDescription(
                page.locale,
                legalSlug,
                savedPayload.seoDescription,
              )
            : savedPayload.seoDescription,
        sections: savedPayload.sections.map((section) => {
          const liveSection = liveSections.find(
            (item) => item.id === section.id,
          );
          return {
            ...section,
            content: (() => {
              const normalized = normalizeLegacySectionCopy(
                page.locale,
                page.slug,
                liveSection?.seedKey,
                section.content,
              );
              return legalSlug &&
                section.type === "rich_text" &&
                liveSection?.seedKey
                ? replaceLegacyLegalContent(
                    page.locale,
                    legalSlug,
                    liveSection.seedKey,
                    normalized,
                  )
                : normalized;
            })(),
          };
        }),
      }
    : liveDraft;

  return Response.json({
    page: {
      id: page.id,
      locale: page.locale,
      published: page.published,
      deletedAt: page.deletedAt,
    },
    draft,
    hasDraft: Boolean(savedDraft),
    draftUpdatedAt: savedDraft?.updatedAt ?? null,
  });
}

export async function PUT(
  request: Request,
  context: RouteContext<"/api/admin/pages/[id]">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const pageId = parsePageId((await context.params).id);
  if (!pageId) return jsonError(400, "invalid_id", "Invalid page.");

  const [page] = await db
    .select()
    .from(pages)
    .where(eq(pages.id, pageId))
    .limit(1);
  if (!page) return jsonError(404, "not_found", "Page not found.");

  const validation = validatePageDraft(await request.json().catch(() => null));
  if (!validation.data) {
    return Response.json(
      {
        ok: false,
        code: "invalid_draft",
        message: "Fix the highlighted section fields before saving.",
        issues: validation.issues,
      },
      { status: 422 },
    );
  }

  const [duplicate] = await db
    .select({ id: pages.id })
    .from(pages)
    .where(
      and(
        eq(pages.slug, validation.data.slug),
        eq(pages.locale, page.locale),
        ne(pages.id, pageId),
      ),
    )
    .limit(1);
  if (duplicate) {
    return jsonError(
      409,
      "slug_exists",
      "This slug is already used in this language.",
    );
  }

  const draftKey = pageDraftKey(pageId);
  const [previousDraft] = await db
    .select({ payload: adminDrafts.payload })
    .from(adminDrafts)
    .where(eq(adminDrafts.draftKey, draftKey))
    .limit(1);
  const payload = validation.data as Record<string, unknown>;
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx
      .insert(adminDrafts)
      .values({
        draftKey,
        entityType: "page",
        entityId: String(pageId),
        locale: page.locale,
        operation: "upsert",
        payload,
        updatedBy: access.identity.userId,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: adminDrafts.draftKey,
        set: {
          payload,
          updatedBy: access.identity.userId,
          updatedAt: now,
        },
      });

    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: previousDraft ? "update" : "create",
      entity: "page_draft",
      entityId: String(pageId),
      diff: {
        before: previousDraft?.payload ?? null,
        after: payload,
      },
    });
  });

  return Response.json({ ok: true, updatedAt: now.toISOString() });
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/pages/[id]">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const pageId = parsePageId((await context.params).id);
  if (!pageId) return jsonError(400, "invalid_id", "Invalid page.");

  const [page] = await db
    .select()
    .from(pages)
    .where(eq(pages.id, pageId))
    .limit(1);
  if (!page) return jsonError(404, "not_found", "Page not found.");
  if (page.slug === "home") {
    return jsonError(409, "home_page", "The home page cannot be deleted.");
  }
  if (page.deletedAt) return Response.json({ ok: true });

  const deletedAt = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(pages)
      .set({ deletedAt, published: false })
      .where(eq(pages.id, pageId));
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "delete",
      entity: "page",
      entityId: String(pageId),
      diff: {
        before: {
          slug: page.slug,
          locale: page.locale,
          published: page.published,
          deletedAt: null,
        },
        after: { deletedAt: deletedAt.toISOString(), published: false },
      },
    });
  });
  revalidateTag(`page:${page.locale}:${page.slug}`, { expire: 0 });
  revalidateTag(`page:${page.locale}:home`, { expire: 0 });
  revalidatePath(publicPagePath(page.locale, page.slug));
  revalidatePath(publicPagePath(page.locale, "home"));

  return Response.json({ ok: true });
}
