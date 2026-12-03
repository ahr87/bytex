import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditLog, media } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { createJsonDiff } from "@/lib/admin/audit";
import { getAssetUsage } from "@/lib/admin/media-usage";
import { createR2Client, getR2Config } from "@/lib/admin/r2";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const altTextSchema = z.object({
  altAr: z.string().trim().min(1).max(500),
  altEn: z.string().trim().min(1).max(500),
});

function parseMediaId(raw: string) {
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/media/[id]">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }
  const id = parseMediaId((await context.params).id);
  if (!id) return jsonError(400, "invalid_id", "Invalid media item.");
  const parsed = altTextSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(
      400,
      "invalid_alt_text",
      "Both Arabic and English alternative text are required.",
    );
  }
  const [before] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  if (!before) return jsonError(404, "not_found", "Media item not found.");
  const [after] = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(media)
      .set(parsed.data)
      .where(eq(media.id, id))
      .returning();
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "update",
      entity: "media",
      entityId: String(id),
      diff: createJsonDiff(
        { altAr: before.altAr, altEn: before.altEn },
        { altAr: updated.altAr, altEn: updated.altEn },
      ),
    });
    return [updated];
  });
  return Response.json({ ok: true, asset: after });
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/media/[id]">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }
  const id = parseMediaId((await context.params).id);
  if (!id) return jsonError(400, "invalid_id", "Invalid media item.");
  const [asset] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  if (!asset) return jsonError(404, "not_found", "Media item not found.");
  const usage = await getAssetUsage(asset.url);
  if (usage.length) {
    return Response.json(
      {
        ok: false,
        code: "asset_in_use",
        message: "This image is still used by published content or a draft.",
        usage,
      },
      { status: 409 },
    );
  }

  if (asset.objectKey) {
    const r2 = getR2Config();
    if (!r2) {
      return jsonError(
        503,
        "r2_unavailable",
        "R2 is not configured; the stored image cannot be removed.",
      );
    }
    const client = createR2Client(r2);
    try {
      await client.send(
        new DeleteObjectCommand({ Bucket: r2.bucket, Key: asset.objectKey }),
      );
    } catch {
      return jsonError(502, "delete_failed", "The image could not be removed from storage.");
    } finally {
      client.destroy();
    }
  }

  await db.transaction(async (tx) => {
    await tx.delete(media).where(eq(media.id, id));
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "delete",
      entity: "media",
      entityId: String(id),
      diff: createJsonDiff(asset, null),
    });
  });
  return Response.json({ ok: true });
}
