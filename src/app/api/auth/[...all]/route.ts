import { and, eq, isNull, gt } from "drizzle-orm";
import { toNextJsHandler } from "better-auth/next-js";
import { db } from "@/db";
import { adminInvites, admins, auditLog, users } from "@/db/schema";
import { getAuth } from "@/lib/auth";
import { findUsableInvite } from "@/lib/admin/invites";
import { hasOwner } from "@/lib/admin/auth";
import { matchesSecret } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

type SignupAuthorization =
  | { kind: "owner"; email: string }
  | { kind: "editor"; email: string; inviteId: number };

async function authorizeSignup(
  request: Request,
): Promise<SignupAuthorization | null> {
  let body: unknown;
  try {
    body = await request.clone().json();
  } catch {
    return null;
  }

  if (!body || typeof body !== "object") return null;
  const value = body as Record<string, unknown>;
  if (typeof value.email !== "string") return null;
  const email = value.email.trim().toLowerCase();

  const setupToken = request.headers.get("x-bytex-setup-token");
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const expectedSetupToken = process.env.ADMIN_SETUP_TOKEN;
  if (
    setupToken &&
    ownerEmail &&
    expectedSetupToken &&
    email === ownerEmail &&
    matchesSecret(setupToken, expectedSetupToken) &&
    !(await hasOwner())
  ) {
    return { kind: "owner", email };
  }

  const inviteToken = request.headers.get("x-bytex-invite-token");
  if (!inviteToken) return null;
  const invite = await findUsableInvite(inviteToken, email);
  return invite ? { kind: "editor", email, inviteId: invite.id } : null;
}

async function normalizedSignupRequest(
  request: Request,
  email: string,
) {
  const body = (await request.clone().json()) as Record<string, unknown>;
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  return new Request(request.url, {
    method: request.method,
    headers,
    body: JSON.stringify({ ...body, email }),
  });
}

async function grantAdminRole(
  authorization: SignupAuthorization,
  userId: string,
) {
  await db.transaction(async (tx) => {
    if (authorization.kind === "owner") {
      const [existingOwner] = await tx
        .select({ userId: admins.userId })
        .from(admins)
        .where(eq(admins.role, "owner"))
        .limit(1);
      if (existingOwner) throw new Error("Owner setup has already been completed.");

      await tx.insert(admins).values({ userId, role: "owner" });
      await tx.insert(auditLog).values({
        adminId: userId,
        action: "create",
        entity: "admin",
        entityId: userId,
        diff: { before: null, after: { email: authorization.email, role: "owner" } },
      });
      return;
    }

    const [invite] = await tx
      .select()
      .from(adminInvites)
      .where(
        and(
          eq(adminInvites.id, authorization.inviteId),
          eq(adminInvites.email, authorization.email),
          isNull(adminInvites.consumedAt),
          isNull(adminInvites.revokedAt),
          gt(adminInvites.expiresAt, new Date()),
        ),
      )
      .limit(1);
    if (!invite) throw new Error("The invite is no longer valid.");

    await tx
      .update(adminInvites)
      .set({ consumedAt: new Date() })
      .where(
        and(
          eq(adminInvites.id, invite.id),
          isNull(adminInvites.consumedAt),
          isNull(adminInvites.revokedAt),
        ),
      );
    await tx.insert(admins).values({ userId, role: "editor" });
    await tx.insert(auditLog).values({
      adminId: userId,
      action: "create",
      entity: "admin",
      entityId: userId,
      diff: { before: null, after: { email: authorization.email, role: "editor" } },
    });
  });
}

async function runAuthHandler(request: Request) {
  const handlers = toNextJsHandler(getAuth());
  const pathname = new URL(request.url).pathname.replace(/\/+$/, "");

  if (request.method === "POST" && pathname.endsWith("/sign-up/email")) {
    const authorization = await authorizeSignup(request);
    if (!authorization) {
      return Response.json(
        { message: "This invitation or setup link is invalid or expired." },
        { status: 404 },
      );
    }

    const response = await handlers.POST(
      await normalizedSignupRequest(request, authorization.email),
    );
    if (!response.ok) return response;

    const payload = (await response.clone().json().catch(() => null)) as
      | { user?: { id?: string } }
      | null;
    const userId = payload?.user?.id;
    if (!userId) return response;

    try {
      await grantAdminRole(authorization, userId);
      return response;
    } catch {
      await db.delete(users).where(eq(users.id, userId)).catch(() => undefined);
      return Response.json(
        { message: "The admin account could not be activated. Contact the owner." },
        { status: 409 },
      );
    }
  }

  return request.method === "GET"
    ? handlers.GET(request)
    : handlers.POST(request);
}

export async function GET(request: Request) {
  return runAuthHandler(request);
}

export async function POST(request: Request) {
  return runAuthHandler(request);
}
