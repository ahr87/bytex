import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, leads } from "@/db/schema";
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

  const rows = await db.select().from(leads).orderBy(desc(leads.createdAt));
  await db.insert(auditLog).values({
    adminId: access.identity.userId,
    action: "export",
    entity: "lead_csv",
    entityId: "all",
    diff: { count: rows.length },
  });

  const columns: Array<[string, keyof (typeof rows)[number]]> = [
    ["رقم الطلب / ID", "id"],
    ["تاريخ الإرسال / Created at", "createdAt"],
    ["الاسم / Name", "name"],
    ["الهاتف / Phone", "phone"],
    ["النشاط / Business type", "businessType"],
    ["عدد المنتجات / Products", "productsCount"],
    ["القناة الحالية / Current channel", "currentChannel"],
    ["تاريخ البدء / Desired date", "desiredDate"],
    ["الباقة / Plan", "planSlug"],
    ["السعر التقديري / Estimated IQD", "estimatedTotalIqd"],
    ["المصدر / Source page", "sourcePage"],
    ["UTM", "utm"],
    ["الحالة / Status", "status"],
    ["ملاحظات / Notes", "notes"],
  ];
  const csv = [
    columns.map(([label]) => csvCell(label)).join(","),
    ...rows.map((row) =>
      columns.map(([, key]) => csvCell(row[key])).join(","),
    ),
  ].join("\r\n");

  return new Response(`\uFEFF${csv}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="bytex-leads.csv"',
      "cache-control": "private, no-store",
    },
  });
}
