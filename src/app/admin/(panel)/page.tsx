import { and, count, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { pages } from "@/db/schema";
import AnalyticsDashboard from "@/app/admin/ui/analytics-dashboard";
import { getAnalyticsReport } from "@/lib/analytics/report";

export default async function AdminDashboardPage() {
  const [[publishedPageCount], initialReport] = await Promise.all([
    db
      .select({ value: count() })
      .from(pages)
      .where(and(eq(pages.published, true), isNull(pages.deletedAt))),
    getAnalyticsReport(7),
  ]);
  return (
    <AnalyticsDashboard
      initialReport={initialReport}
      publishedPages={publishedPageCount?.value ?? 0}
    />
  );
}
