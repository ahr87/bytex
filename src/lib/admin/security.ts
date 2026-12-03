import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function hashAdminToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createAdminToken() {
  return randomBytes(32).toString("base64url");
}

export function matchesSecret(candidate: string, expected: string) {
  const candidateBytes = Buffer.from(candidate);
  const expectedBytes = Buffer.from(expected);
  return (
    candidateBytes.length === expectedBytes.length &&
    timingSafeEqual(candidateBytes, expectedBytes)
  );
}

export function isTrustedMutationOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const productionOrigin = configuredSiteUrl
    ? new URL(configuredSiteUrl).origin
    : "https://bytexiq.com";
  const trusted = new Set([
    productionOrigin,
    ...(process.env.REPLIT_DEV_DOMAIN
      ? [`https://${process.env.REPLIT_DEV_DOMAIN}`]
      : []),
    ...(process.env.NODE_ENV !== "production"
      ? ["http://localhost:5000", "http://127.0.0.1:5000"]
      : []),
  ]);

  return trusted.has(origin);
}

export function jsonError(
  status: number,
  code: string,
  message: string,
) {
  return Response.json({ ok: false, code, message }, { status });
}
