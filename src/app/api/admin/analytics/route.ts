import { requireAdminApi } from "@/lib/admin/auth";
import { getAnalyticsReport } from "@/lib/analytics/report";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;

  const requestedDays = new URL(request.url).searchParams.get("days") ?? "7";
  if (!["7", "30", "90"].includes(requestedDays)) {
    return Response.json(
      { ok: false, code: "invalid_range" },
      { status: 400 },
    );
  }
  const report = await getAnalyticsReport(Number(requestedDays) as 7 | 30 | 90);
  return Response.json({ ok: true, report });
}
