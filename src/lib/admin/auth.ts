import "server-only";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { admins, users } from "@/db/schema";
import { getAuth } from "@/lib/auth";
import { jsonError } from "@/lib/admin/security";

export type AdminRole = "owner" | "editor";

export type AdminIdentity = {
  userId: string;
  name: string;
  email: string;
  role: AdminRole;
  twoFactorEnabled: boolean;
};

async function resolveAdmin(requestHeaders: Headers) {
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;

  const [admin] = await db
    .select({
      userId: admins.userId,
      role: admins.role,
      name: users.name,
      email: users.email,
      twoFactorEnabled: users.twoFactorEnabled,
    })
    .from(admins)
    .innerJoin(users, eq(admins.userId, users.id))
    .where(eq(admins.userId, session.user.id))
    .limit(1);

  if (!admin) return null;
  return admin as AdminIdentity;
}

export async function getAdminIdentity() {
  return resolveAdmin(await headers());
}

export async function requireAdminPage(options?: {
  allowTwoFactorSetup?: boolean;
  ownerOnly?: boolean;
}) {
  const identity = await getAdminIdentity();
  if (!identity) redirect("/admin/login");
  if (!identity.twoFactorEnabled && !options?.allowTwoFactorSetup) {
    redirect("/admin/2fa");
  }
  if (options?.ownerOnly && identity.role !== "owner") {
    redirect("/admin");
  }
  return identity;
}

export async function requireAdminApi(
  request: Request,
  options?: { allowTwoFactorSetup?: boolean; ownerOnly?: boolean },
) {
  const identity = await resolveAdmin(request.headers);
  if (!identity) {
    return {
      identity: null,
      response: jsonError(401, "unauthorized", "Sign in to continue."),
    } as const;
  }
  if (!identity.twoFactorEnabled && !options?.allowTwoFactorSetup) {
    return {
      identity: null,
      response: jsonError(403, "two_factor_required", "Complete two-factor setup."),
    } as const;
  }
  if (options?.ownerOnly && identity.role !== "owner") {
    return {
      identity: null,
      response: jsonError(403, "forbidden", "Owner access is required."),
    } as const;
  }
  return { identity, response: null } as const;
}

export async function hasOwner() {
  const result = await db
    .select({ userId: admins.userId })
    .from(admins)
    .where(eq(admins.role, "owner"))
    .limit(1);
  return result.length > 0;
}
