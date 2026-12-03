import "server-only";

import { db } from "@/db";
import { auditLog } from "@/db/schema";

const privateKey = /password|secret|token|backup.?codes|cookie|hash/i;

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, nested]) => [
      key,
      privateKey.test(key) ? "[redacted]" : redact(nested),
    ]),
  );
}

export function createJsonDiff(before: unknown, after: unknown) {
  return {
    before: redact(before ?? null),
    after: redact(after ?? null),
  };
}

export async function writeAuditLog(input: {
  adminId: string;
  action: "create" | "update" | "delete" | "restore";
  entity: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
}) {
  await db.insert(auditLog).values({
    adminId: input.adminId,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId,
    diff: createJsonDiff(input.before, input.after),
  });
}
