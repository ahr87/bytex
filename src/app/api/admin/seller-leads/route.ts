import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { sellerLeadStatusEnum, sellerLeads } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const statusValues = sellerLeadStatusEnum.enumValues;

export async function GET(request: Request) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;

  const rawStatus = new URL(request.url).searchParams.get("status");
  if (rawStatus && !statusValues.includes(rawStatus as (typeof statusValues)[number])) {
    return jsonError(400, "invalid_status", "Choose a valid seller lead status.");
  }

  const rows = await db
    .select()
    .from(sellerLeads)
    .where(
      rawStatus
        ? eq(sellerLeads.status, rawStatus as (typeof statusValues)[number])
        : undefined,
    )
    .orderBy(
      sql`CASE WHEN ${sellerLeads.status} = 'new' THEN 0 ELSE 1 END`,
      desc(sellerLeads.createdAt),
    )
    .limit(500);

  return Response.json({ leads: rows });
}
