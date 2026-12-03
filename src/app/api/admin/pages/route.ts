import { and, asc, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { adminDrafts, auditLog, pages } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import {
  createPageSchema,
  pageDraftKey,
} from "@/lib/admin/pages";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;

  const [pageRows, draftRows] = await Promise.all([
    db.select().from(pages).orderBy(asc(pages.sortOrder), asc(pages.id)),
    db
      .select({
        entityId: adminDrafts.entityId,
        updatedAt: adminDrafts.updatedAt,
      })
      .from(adminDrafts)
      .where(eq(adminDrafts.entityType, "page")),
  ]);
  const draftsByPage = new Map(
    draftRows.map((draft) => [Number(draft.entityId), draft.updatedAt]),
  );

  const grouped = new Map<
    string,
    {
      slug: string;
      locales: Partial<
        Record<
          "ar" | "en",
          {
            id: number;
            title: string;
            published: boolean;
            deletedAt: Date | null;
            draftUpdatedAt: Date | null;
          }
        >
      >;
    }
  >();

  for (const page of pageRows) {
    const entry = grouped.get(page.slug) ?? { slug: page.slug, locales: {} };
    entry.locales[page.locale] = {
      id: page.id,
      title: page.title,
      published: page.published,
      deletedAt: page.deletedAt,
      draftUpdatedAt: draftsByPage.get(page.id) ?? null,
    };
    grouped.set(page.slug, entry);
  }

  const pagesList = [...grouped.values()].map((entry) => ({
    ...entry,
    missingLocales: (["ar", "en"] as const).filter(
      (locale) => !entry.locales[locale],
    ),
  }));
  const [[countResult]] = await Promise.all([
    db.select({ value: count() }).from(pages),
  ]);

  return Response.json({ pages: pagesList, total: countResult?.value ?? 0 });
}

export async function POST(request: Request) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const parsed = createPageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "invalid_page", "Enter a title and a valid page slug.");
  }

  const [existing] = await db
    .select({ id: pages.id })
    .from(pages)
    .where(
      and(
        eq(pages.slug, parsed.data.slug),
        eq(pages.locale, parsed.data.locale),
      ),
    )
    .limit(1);
  if (existing) {
    return jsonError(
      409,
      "slug_exists",
      "A page with this slug already exists in this language.",
    );
  }

  const result = await db.transaction(async (tx) => {
    const [page] = await tx
      .insert(pages)
      .values({
        slug: parsed.data.slug,
        title: parsed.data.title,
        locale: parsed.data.locale,
        published: false,
      })
      .returning();
    const payload = {
      slug: page.slug,
      title: page.title,
      seoTitle: page.seoTitle,
      seoDescription: page.seoDescription,
      ogImageUrl: page.ogImageUrl,
      sections: [],
    };
    await tx.insert(adminDrafts).values({
      draftKey: pageDraftKey(page.id),
      entityType: "page",
      entityId: String(page.id),
      locale: page.locale,
      operation: "upsert",
      payload,
      updatedBy: access.identity.userId,
    });
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "create",
      entity: "page",
      entityId: String(page.id),
      diff: { before: null, after: { slug: page.slug, title: page.title } },
    });
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "create",
      entity: "page_draft",
      entityId: String(page.id),
      diff: { before: null, after: payload },
    });
    return page;
  });

  const [countResult] = await db.select({ value: count() }).from(pages);

  return Response.json(
    { id: result.id, locale: result.locale, total: countResult?.value ?? 0 },
    { status: 201 },
  );
}
