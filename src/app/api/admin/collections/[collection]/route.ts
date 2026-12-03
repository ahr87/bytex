import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  addons,
  auditLog,
  adminDrafts,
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
  type CollectionName,
} from "@/lib/admin/collections";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const draftRequestSchema = z.object({
  entityId: z.string().nullable().optional(),
  operation: z.enum(["upsert", "delete"]).default("upsert"),
  payload: z.record(z.string(), z.unknown()),
});

export async function GET(
  request: Request,
  context: RouteContext<"/api/admin/collections/[collection]">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  const { collection: rawCollection } = await context.params;
  if (!isCollectionName(rawCollection)) {
    return jsonError(404, "unknown_collection", "Collection not found.");
  }
  const entityType = `collection:${rawCollection}`;

  const [records, drafts] = await Promise.all([
    getLiveRecords(rawCollection),
    db
      .select()
      .from(adminDrafts)
      .where(eq(adminDrafts.entityType, entityType)),
  ]);
  const byEntityId = new Map(drafts.map((draft) => [draft.entityId, draft]));
  const merged = records.map((record) => {
    const draft = byEntityId.get(String(record.id));
    return draft
      ? {
          ...record,
          _draft: {
            draftKey: draft.draftKey,
            operation: draft.operation,
            payload: draft.payload,
            updatedAt: draft.updatedAt,
          },
        }
      : record;
  });
  const newDrafts = drafts
    .filter((draft) => draft.entityId?.startsWith("new-"))
    .map((draft) => ({
      id: null,
      _draft: {
        draftKey: draft.draftKey,
        operation: draft.operation,
        payload: draft.payload,
        updatedAt: draft.updatedAt,
      },
    }));

  return Response.json({
    records: [...merged, ...newDrafts],
    collection: rawCollection,
  });
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/admin/collections/[collection]">,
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
  const requestData = draftRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!requestData.success) {
    return jsonError(400, "invalid_draft", "Enter a valid collection draft.");
  }

  const operation = requestData.data.operation;
  const entityId = requestData.data.entityId ?? `new-${crypto.randomUUID()}`;
  if (operation === "delete") {
    if (!/^\d+$/.test(entityId)) {
      return jsonError(400, "invalid_delete", "Only a saved item can be deleted.");
    }
  } else {
    const parsed = parseCollectionPayload(rawCollection, requestData.data.payload);
    if (!parsed.success) {
      return jsonError(400, "invalid_content", "Review the content fields.");
    }
    requestData.data.payload = parsed.data as Record<string, unknown>;
  }

  if (!entityId.startsWith("new-") && !/^\d+$/.test(entityId)) {
    return jsonError(400, "invalid_id", "Invalid collection item.");
  }
  const draftKey = `collection:${rawCollection}:${entityId}`;
  const entityType = `collection:${rawCollection}`;
  const locale =
    requestData.data.payload.locale === "ar" ||
    requestData.data.payload.locale === "en"
      ? requestData.data.payload.locale
      : null;

  await db.transaction(async (tx) => {
    const [before] = await tx
      .select()
      .from(adminDrafts)
      .where(eq(adminDrafts.draftKey, draftKey))
      .limit(1);
    await tx
      .insert(adminDrafts)
      .values({
        draftKey,
        entityType,
        entityId,
        locale,
        operation,
        payload: requestData.data.payload,
        updatedBy: access.identity.userId,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: adminDrafts.draftKey,
        set: {
          entityType,
          entityId,
          locale,
          operation,
          payload: requestData.data.payload,
          updatedBy: access.identity.userId,
          updatedAt: new Date(),
        },
      });
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: before ? "update" : "create",
      entity: `collection:${rawCollection}:draft`,
      entityId,
      diff: createJsonDiff(before?.payload ?? null, {
        operation,
        payload: requestData.data.payload,
      }),
    });
  });

  return Response.json({ ok: true, draftKey, entityId });
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/collections/[collection]">,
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
  const entityId = new URL(request.url).searchParams.get("entityId");
  if (!entityId || (!entityId.startsWith("new-") && !/^\d+$/.test(entityId))) {
    return jsonError(400, "invalid_id", "Invalid draft.");
  }
  const draftKey = `collection:${rawCollection}:${entityId}`;
  await db.transaction(async (tx) => {
    const [draft] = await tx
      .select()
      .from(adminDrafts)
      .where(eq(adminDrafts.draftKey, draftKey))
      .limit(1);
    if (!draft) return;
    await tx.delete(adminDrafts).where(eq(adminDrafts.draftKey, draftKey));
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "delete",
      entity: `collection:${rawCollection}:draft`,
      entityId,
      diff: createJsonDiff(draft.payload, null),
    });
  });
  return Response.json({ ok: true });
}

async function getLiveRecords(collection: CollectionName): Promise<Array<Record<string, unknown>>> {
  switch (collection) {
    case "plans":
      return (await db.select().from(plans).orderBy(asc(plans.sortOrder), asc(plans.id))) as unknown as Array<Record<string, unknown>>;
    case "addons":
      return (await db.select().from(addons).orderBy(asc(addons.sortOrder), asc(addons.id))) as unknown as Array<Record<string, unknown>>;
    case "faqs":
      return (await db.select().from(faqs).orderBy(asc(faqs.locale), asc(faqs.sortOrder), asc(faqs.id))) as unknown as Array<Record<string, unknown>>;
    case "portfolio":
      return (await db.select().from(portfolioItems).orderBy(asc(portfolioItems.locale), asc(portfolioItems.sortOrder), asc(portfolioItems.id))) as unknown as Array<Record<string, unknown>>;
    case "testimonials":
      return (await db.select().from(testimonials).orderBy(asc(testimonials.locale), asc(testimonials.sortOrder), asc(testimonials.id))) as unknown as Array<Record<string, unknown>>;
  }
}
