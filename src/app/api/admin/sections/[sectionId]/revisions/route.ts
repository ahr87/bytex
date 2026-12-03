import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { sectionRevisions, sections } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: RouteContext<"/api/admin/sections/[sectionId]/revisions">,
) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;

  const sectionId = Number((await context.params).sectionId);
  if (!Number.isSafeInteger(sectionId) || sectionId < 1) {
    return jsonError(400, "invalid_id", "Invalid section.");
  }

  const [section] = await db
    .select({ id: sections.id })
    .from(sections)
    .where(eq(sections.id, sectionId))
    .limit(1);
  if (!section) return jsonError(404, "not_found", "Section not found.");

  const revisions = await db
    .select({
      id: sectionRevisions.id,
      snapshot: sectionRevisions.snapshot,
      action: sectionRevisions.action,
      createdAt: sectionRevisions.createdAt,
    })
    .from(sectionRevisions)
    .where(eq(sectionRevisions.sectionId, sectionId))
    .orderBy(desc(sectionRevisions.id))
    .limit(10);

  return Response.json({ revisions });
}
