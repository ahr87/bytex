import { eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { db } from "@/db";
import {
  addons,
  adminDrafts,
  auditLog,
  faqs,
  plans,
  portfolioItems,
  testimonials,
} from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { createJsonDiff } from "@/lib/admin/audit";
import {
  isCollectionName,
  parseCollectionPayload,
} from "@/lib/admin/collections";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: RouteContext<"/api/admin/collections/[collection]/publish">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }
  const { collection: rawCollection } = await context.params;
  if (!isCollectionName(rawCollection)) {
    return jsonError(404, "unknown_collection", "Collection not found.");
  }
  const body = await request.json().catch(() => null);
  const draftKey =
    body && typeof body === "object" && "draftKey" in body
      ? (body as { draftKey?: unknown }).draftKey
      : null;
  if (typeof draftKey !== "string" || !draftKey.startsWith(`collection:${rawCollection}:`)) {
    return jsonError(400, "invalid_draft", "Choose a valid saved draft.");
  }

  let result;
  try {
    result = await db.transaction(async (tx) => {
    const [draft] = await tx
      .select()
      .from(adminDrafts)
      .where(eq(adminDrafts.draftKey, draftKey))
      .limit(1);
    if (!draft || draft.entityType !== `collection:${rawCollection}`) {
      return { response: jsonError(404, "draft_not_found", "Draft not found.") };
    }

    const idCandidate =
      draft.entityId && /^\d+$/.test(draft.entityId)
        ? Number(draft.entityId)
        : null;
    const id =
      idCandidate !== null && Number.isSafeInteger(idCandidate) && idCandidate > 0
        ? idCandidate
        : null;
    const isNew = draft.entityId?.startsWith("new-") ?? false;
    if (!isNew && !id) {
      return { response: jsonError(400, "invalid_id", "Invalid collection item.") };
    }
    if (draft.operation === "delete") {
      if (!id) {
        return { response: jsonError(400, "invalid_delete", "This draft cannot delete a saved item.") };
      }
      const before = await findRecord(tx, rawCollection, id);
      if (!before) {
        return { response: jsonError(404, "item_not_found", "Item not found.") };
      }
      await deleteRecord(tx, rawCollection, id);
      await tx.insert(auditLog).values({
        adminId: access.identity.userId,
        action: "delete",
        entity: rawCollection,
        entityId: String(id),
        diff: createJsonDiff(before, null),
      });
      await tx.delete(adminDrafts).where(eq(adminDrafts.draftKey, draftKey));
      return { ok: true, action: "delete", id, locale: draft.locale };
    }

    const parsed = parseCollectionPayload(rawCollection, draft.payload);
    if (!parsed.success) {
      return { response: jsonError(400, "invalid_content", "Review the draft before publishing.") };
    }
    const payload = parsed.data as Record<string, unknown>;
    const before = id ? await findRecord(tx, rawCollection, id) : null;
    if (id && !before) {
      return { response: jsonError(404, "item_not_found", "Item not found.") };
    }
    const after = isNew
      ? await insertRecord(tx, rawCollection, payload)
      : await updateRecord(tx, rawCollection, id!, payload);
    const savedId = Number((after as { id: number }).id);
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: before ? "update" : "create",
      entity: rawCollection,
      entityId: String(savedId),
      diff: createJsonDiff(before, after),
    });
    await tx.delete(adminDrafts).where(eq(adminDrafts.draftKey, draftKey));
    return {
      ok: true,
      action: "upsert",
      id: savedId,
      locale: draft.locale,
    };
    });
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505"
    ) {
      return jsonError(
        409,
        "duplicate_content",
        "An item with this key already exists for that language.",
      );
    }
    throw error;
  }

  if ("response" in result) return result.response;
  const locales =
    rawCollection === "plans" || rawCollection === "addons"
      ? (["ar", "en"] as const)
      : result.locale
        ? ([result.locale] as const)
        : (["ar", "en"] as const);
  for (const locale of locales) {
    revalidateTag(`page:${locale}:home`, "max");
    revalidatePath(locale === "ar" ? "/" : "/en");
  }
  return Response.json(result);
}

async function findRecord(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  collection: "plans" | "addons" | "faqs" | "portfolio" | "testimonials",
  id: number,
): Promise<unknown | null> {
  switch (collection) {
    case "plans": {
      const [row] = await tx.select().from(plans).where(eq(plans.id, id)).limit(1);
      return row ?? null;
    }
    case "addons": {
      const [row] = await tx.select().from(addons).where(eq(addons.id, id)).limit(1);
      return row ?? null;
    }
    case "faqs": {
      const [row] = await tx.select().from(faqs).where(eq(faqs.id, id)).limit(1);
      return row ?? null;
    }
    case "portfolio": {
      const [row] = await tx.select().from(portfolioItems).where(eq(portfolioItems.id, id)).limit(1);
      return row ?? null;
    }
    case "testimonials": {
      const [row] = await tx.select().from(testimonials).where(eq(testimonials.id, id)).limit(1);
      return row ?? null;
    }
  }
}

async function insertRecord(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  collection: "plans" | "addons" | "faqs" | "portfolio" | "testimonials",
  payload: Record<string, unknown>,
): Promise<unknown> {
  switch (collection) {
    case "plans": {
      const [row] = await tx.insert(plans).values(payload as typeof plans.$inferInsert).returning();
      return row;
    }
    case "addons": {
      const [row] = await tx.insert(addons).values(payload as typeof addons.$inferInsert).returning();
      return row;
    }
    case "faqs": {
      const [row] = await tx.insert(faqs).values(payload as typeof faqs.$inferInsert).returning();
      return row;
    }
    case "portfolio": {
      const [row] = await tx.insert(portfolioItems).values(payload as typeof portfolioItems.$inferInsert).returning();
      return row;
    }
    case "testimonials": {
      const [row] = await tx.insert(testimonials).values(payload as typeof testimonials.$inferInsert).returning();
      return row;
    }
  }
}

async function updateRecord(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  collection: "plans" | "addons" | "faqs" | "portfolio" | "testimonials",
  id: number,
  payload: Record<string, unknown>,
): Promise<unknown> {
  switch (collection) {
    case "plans": {
      const [row] = await tx.update(plans).set(payload as Partial<typeof plans.$inferInsert>).where(eq(plans.id, id)).returning();
      return row;
    }
    case "addons": {
      const [row] = await tx.update(addons).set(payload as Partial<typeof addons.$inferInsert>).where(eq(addons.id, id)).returning();
      return row;
    }
    case "faqs": {
      const [row] = await tx.update(faqs).set(payload as Partial<typeof faqs.$inferInsert>).where(eq(faqs.id, id)).returning();
      return row;
    }
    case "portfolio": {
      const [row] = await tx.update(portfolioItems).set(payload as Partial<typeof portfolioItems.$inferInsert>).where(eq(portfolioItems.id, id)).returning();
      return row;
    }
    case "testimonials": {
      const [row] = await tx.update(testimonials).set(payload as Partial<typeof testimonials.$inferInsert>).where(eq(testimonials.id, id)).returning();
      return row;
    }
  }
}

async function deleteRecord(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  collection: "plans" | "addons" | "faqs" | "portfolio" | "testimonials",
  id: number,
) {
  switch (collection) {
    case "plans":
      await tx.delete(plans).where(eq(plans.id, id));
      break;
    case "addons":
      await tx.delete(addons).where(eq(addons.id, id));
      break;
    case "faqs":
      await tx.delete(faqs).where(eq(faqs.id, id));
      break;
    case "portfolio":
      await tx.delete(portfolioItems).where(eq(portfolioItems.id, id));
      break;
    case "testimonials":
      await tx.delete(testimonials).where(eq(testimonials.id, id));
      break;
  }
}
