import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, sellerLeads } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

function csvCell(value: unknown) {
  let text =
    value === null || value === undefined
      ? ""
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
  if (/^[\t\r\n ]*[=+\-@]/u.test(text)) text = `'${text}`;
  return `"${text.replace(/"/gu, '""')}"`;
}

export async function GET(request: Request) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;

  const rows = await db
    .select()
    .from(sellerLeads)
    .orderBy(desc(sellerLeads.createdAt));
  await db.insert(auditLog).values({
    adminId: access.identity.userId,
    action: "export",
    entity: "seller_lead_csv",
    entityId: "all",
    diff: { count: rows.length },
  });

  const columns: Array<[string, keyof (typeof rows)[number]]> = [
    ["ID", "id"],
    ["Created at", "createdAt"],
    ["Name", "name"],
    ["Phone", "phone"],
    ["Page", "page"],
    ["Monthly orders", "ordersRange"],
    ["Main pain", "mainPain"],
    ["Calculator snapshot", "calculatorSnapshot"],
    ["UTM source", "utmSource"],
    ["UTM campaign", "utmCampaign"],
    ["UTM content", "utmContent"],
    ["Status", "status"],
    ["Notes", "notes"],
  ];
  const csv = [
    columns.map(([label]) => csvCell(label)).join(","),
    ...rows.map((row) => columns.map(([, key]) => csvCell(row[key])).join(",")),
  ].join("\r\n");

  return new Response(`\uFEFF${csv}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition":
        'attachment; filename="bytex-seller-leads.csv"',
      "cache-control": "private, no-store",
    },
  });
}
