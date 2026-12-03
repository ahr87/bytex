import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { leadStatusEnum, leads } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const statusSchema = z.enum(["new", "contacted", "quoted", "won", "lost"]);
type LeadStatus = (typeof leadStatusEnum.enumValues)[number];

export async function GET(request: Request) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;

  const url = new URL(request.url);
  const rawStatus = url.searchParams.get("status");
  if (rawStatus && !statusSchema.safeParse(rawStatus).success) {
    return jsonError(400, "invalid_status", "Choose a valid lead status.");
  }

  const rows = await db
    .select()
    .from(leads)
    .where(rawStatus ? eq(leads.status, rawStatus as LeadStatus) : undefined)
    .orderBy(desc(leads.createdAt))
    .limit(250);

  return Response.json({ leads: rows });
}
