import { and, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { adminInvites, auditLog, users } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import {
  createAdminToken,
  hashAdminToken,
  isTrustedMutationOrigin,
  jsonError,
} from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const inviteSchema = z.object({
  email: z.string().trim().email().max(254),
});

export async function GET(request: Request) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;

  const invites = await db
    .select({
      id: adminInvites.id,
      email: adminInvites.email,
      expiresAt: adminInvites.expiresAt,
      consumedAt: adminInvites.consumedAt,
      revokedAt: adminInvites.revokedAt,
      createdAt: adminInvites.createdAt,
    })
    .from(adminInvites)
    .orderBy(desc(adminInvites.createdAt))
    .limit(50);

  const now = Date.now();
  return Response.json({
    invites: invites.map((invite) => ({
      ...invite,
      expired: invite.expiresAt.getTime() <= now,
    })),
  });
}

export async function POST(request: Request) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const parsed = inviteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "invalid_email", "Enter a valid email address.");
  }
  const email = parsed.data.email.toLowerCase();

  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existingUser) {
    return jsonError(409, "account_exists", "This email already has an account.");
  }

  const now = new Date();
  const token = createAdminToken();
  const expiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const result = await db.transaction(async (tx) => {
    const revokedInvites = await tx
      .update(adminInvites)
      .set({ revokedAt: now })
      .where(
        and(
          eq(adminInvites.email, email),
          isNull(adminInvites.consumedAt),
          isNull(adminInvites.revokedAt),
        ),
      )
      .returning({ id: adminInvites.id, email: adminInvites.email });
    if (revokedInvites.length) {
      await tx.insert(auditLog).values(
        revokedInvites.map((invite) => ({
          adminId: access.identity.userId,
          action: "update",
          entity: "admin_invite",
          entityId: String(invite.id),
          diff: {
            before: { email: invite.email, revokedAt: null },
            after: { email: invite.email, revokedAt: now.toISOString() },
          },
        })),
      );
    }

    const [invite] = await tx
      .insert(adminInvites)
      .values({
        email,
        tokenHash: hashAdminToken(token),
        expiresAt,
        createdBy: access.identity.userId,
      })
      .returning({ id: adminInvites.id });

    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "create",
      entity: "admin_invite",
      entityId: String(invite.id),
      diff: {
        before: null,
        after: { email, expiresAt: expiresAt.toISOString() },
      },
    });
    return invite;
  });

  return Response.json({
    invite: {
      id: result.id,
      email,
      expiresAt: expiresAt.toISOString(),
      link: `/admin/invite#${token}`,
    },
  });
}
