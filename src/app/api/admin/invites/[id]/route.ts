import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { adminInvites } from "@/db/schema";
import { writeAuditLog } from "@/lib/admin/audit";
import { requireAdminApi } from "@/lib/admin/auth";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/invites/[id]">,
) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const id = Number((await context.params).id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return jsonError(400, "invalid_id", "Invalid invite.");
  }

  const [invite] = await db
    .select()
    .from(adminInvites)
    .where(eq(adminInvites.id, id))
    .limit(1);
  if (!invite) return jsonError(404, "not_found", "Invite not found.");
  if (invite.consumedAt) {
    return jsonError(409, "already_used", "This invite has already been used.");
  }
  if (invite.revokedAt) {
    return Response.json({ ok: true });
  }

  const [updated] = await db
    .update(adminInvites)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(adminInvites.id, id),
        isNull(adminInvites.consumedAt),
        isNull(adminInvites.revokedAt),
      ),
    )
    .returning({ id: adminInvites.id });

  if (updated) {
    await writeAuditLog({
      adminId: access.identity.userId,
      action: "update",
      entity: "admin_invite",
      entityId: String(id),
      before: { email: invite.email, revokedAt: null },
      after: { email: invite.email, revokedAt: new Date().toISOString() },
    });
  }

  return Response.json({ ok: true });
}
