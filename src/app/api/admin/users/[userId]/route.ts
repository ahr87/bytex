import { count, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { admins, auditLog, users } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const roleSchema = z.object({ role: z.enum(["owner", "editor"]) });

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/users/[userId]">,
) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const userId = (await context.params).userId;
  const parsed = roleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "invalid_role", "Choose a valid role.");

  const [target] = await db
    .select({ userId: admins.userId, role: admins.role, email: users.email })
    .from(admins)
    .innerJoin(users, eq(admins.userId, users.id))
    .where(eq(admins.userId, userId))
    .limit(1);
  if (!target) return jsonError(404, "not_found", "Admin user not found.");
  const result = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(5012, 1)`);
    const [currentTarget] = await tx
      .select({ role: admins.role })
      .from(admins)
      .where(eq(admins.userId, userId))
      .limit(1);
    if (!currentTarget) return "not_found" as const;
    if (currentTarget.role === parsed.data.role) return "unchanged" as const;
    if (currentTarget.role === "owner" && parsed.data.role === "editor") {
      const [owners] = await tx
        .select({ value: count() })
        .from(admins)
        .where(eq(admins.role, "owner"));
      if ((owners?.value ?? 0) <= 1) return "last_owner" as const;
    }

    await tx
      .update(admins)
      .set({ role: parsed.data.role })
      .where(eq(admins.userId, userId));
    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "update",
      entity: "admin",
      entityId: userId,
        diff: {
          before: { email: target.email, role: currentTarget.role },
          after: { email: target.email, role: parsed.data.role },
        },
    });
    return "ok" as const;
  });
  if (result === "last_owner") {
    return jsonError(409, "last_owner", "The last owner cannot be demoted.");
  }
  if (result === "not_found") {
    return jsonError(404, "not_found", "Admin user not found.");
  }

  return Response.json({ ok: true });
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/users/[userId]">,
) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const userId = (await context.params).userId;
  if (userId === access.identity.userId) {
    return jsonError(409, "cannot_remove_self", "You cannot remove your own account.");
  }

  const [target] = await db
    .select({ userId: admins.userId, role: admins.role, email: users.email })
    .from(admins)
    .innerJoin(users, eq(admins.userId, users.id))
    .where(eq(admins.userId, userId))
    .limit(1);
  if (!target) return jsonError(404, "not_found", "Admin user not found.");
  const result = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(5012, 1)`);
    const [currentTarget] = await tx
      .select({ role: admins.role, email: users.email })
      .from(admins)
      .innerJoin(users, eq(admins.userId, users.id))
      .where(eq(admins.userId, userId))
      .limit(1);
    if (!currentTarget) return "not_found" as const;
    if (currentTarget.role === "owner") {
      const [owners] = await tx
        .select({ value: count() })
        .from(admins)
        .where(eq(admins.role, "owner"));
      if ((owners?.value ?? 0) <= 1) return "last_owner" as const;
    }

    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "delete",
      entity: "admin",
      entityId: userId,
      diff: {
        before: { email: currentTarget.email, role: currentTarget.role },
        after: null,
      },
    });
    await tx.delete(users).where(eq(users.id, userId));
    return "ok" as const;
  });
  if (result === "last_owner") {
    return jsonError(409, "last_owner", "The last owner cannot be removed.");
  }
  if (result === "not_found") {
    return jsonError(404, "not_found", "Admin user not found.");
  }

  return Response.json({ ok: true });
}
