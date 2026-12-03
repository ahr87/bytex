import "server-only";

import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { adminInvites } from "@/db/schema";
import { hashAdminToken } from "@/lib/admin/security";

export async function findUsableInvite(token: string, email: string) {
  const [invite] = await db
    .select()
    .from(adminInvites)
    .where(
      and(
        eq(adminInvites.tokenHash, hashAdminToken(token)),
        eq(adminInvites.email, email.toLowerCase()),
        isNull(adminInvites.consumedAt),
        isNull(adminInvites.revokedAt),
        gt(adminInvites.expiresAt, new Date()),
      ),
    )
    .limit(1);

  return invite ?? null;
}
