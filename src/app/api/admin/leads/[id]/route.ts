import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditLog, leads } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const leadUpdateSchema = z
  .object({
    status: z.enum(["new", "contacted", "quoted", "won", "lost"]).optional(),
    notes: z.string().max(4000).optional(),
  })
  .refine((value) => value.status !== undefined || value.notes !== undefined);

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/leads/[id]">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const id = Number((await context.params).id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return jsonError(400, "invalid_id", "Invalid lead.");
  }
  const parsed = leadUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "invalid_update", "Enter a valid status or note.");
  }

  const [lead] = await db
    .select()
    .from(leads)
    .where(eq(leads.id, id))
    .limit(1);
  if (!lead) return jsonError(404, "not_found", "Lead not found.");

  const after = {
    status: parsed.data.status ?? lead.status,
    notes: parsed.data.notes ?? lead.notes,
  };
  await db.transaction(async (tx) => {
    await tx
      .update(leads)
      .set(after)
      .where(eq(leads.id, id));
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "update",
      entity: "lead",
      entityId: String(id),
      diff: {
        before: { status: lead.status, notes: lead.notes },
        after,
      },
    });
  });

  return Response.json({ ok: true, lead: { id, ...after } });
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/leads/[id]">,
) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const id = Number((await context.params).id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return jsonError(400, "invalid_id", "Invalid lead.");
  }
  const [lead] = await db
    .select({ id: leads.id })
    .from(leads)
    .where(eq(leads.id, id))
    .limit(1);
  if (!lead) return jsonError(404, "not_found", "Lead not found.");

  await db.transaction(async (tx) => {
    await tx
      .delete(auditLog)
      .where(
        and(
          eq(auditLog.entity, "lead"),
          eq(auditLog.entityId, String(id)),
        ),
      );
    await tx.delete(leads).where(eq(leads.id, id));
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "delete",
      entity: "lead",
      entityId: String(id),
      diff: {
        before: { recordExists: true },
        after: { recordExists: false, reason: "privacy_request" },
      },
    });
  });

  return Response.json({ ok: true });
}
