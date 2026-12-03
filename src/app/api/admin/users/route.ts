import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { admins, users } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;

  const list = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: admins.role,
      twoFactorEnabled: users.twoFactorEnabled,
      createdAt: admins.createdAt,
    })
    .from(admins)
    .innerJoin(users, eq(admins.userId, users.id))
    .orderBy(desc(admins.createdAt));

  return Response.json({ users: list });
}
