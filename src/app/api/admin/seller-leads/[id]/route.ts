import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditLog, sellerLeadStatusEnum, sellerLeads } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const sellerLeadUpdateSchema = z
  .object({
    status: z.enum(sellerLeadStatusEnum.enumValues).optional(),
    notes: z.string().max(4000).optional(),
  })
  .refine((value) => value.status !== undefined || value.notes !== undefined);

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/seller-leads/[id]">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const id = Number((await context.params).id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return jsonError(400, "invalid_id", "Invalid seller lead.");
  }
  const parsed = sellerLeadUpdateSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(400, "invalid_update", "Enter a valid status or note.");
  }

  const [lead] = await db
    .select()
    .from(sellerLeads)
    .where(eq(sellerLeads.id, id))
    .limit(1);
  if (!lead) return jsonError(404, "not_found", "Seller lead not found.");

  const after = {
    status: parsed.data.status ?? lead.status,
    notes: parsed.data.notes ?? lead.notes,
  };
  await db.transaction(async (tx) => {
    await tx.update(sellerLeads).set(after).where(eq(sellerLeads.id, id));
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "update",
      entity: "seller_lead",
      entityId: String(id),
      diff: {
        before: { status: lead.status, notes: lead.notes },
        after,
      },
    });
  });

  return Response.json({ ok: true, lead: { id, ...after } });
}
