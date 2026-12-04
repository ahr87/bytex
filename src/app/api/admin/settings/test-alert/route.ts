import { eq } from "drizzle-orm";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";
import { sendLeadAlert } from "@/lib/analytics/lead-alerts";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const [settings] = await db
    .select({ leadAlertEmail: siteSettings.leadAlertEmail })
    .from(siteSettings)
    .where(eq(siteSettings.id, 1))
    .limit(1);
  const recipient = settings?.leadAlertEmail?.trim();
  if (!recipient) {
    return jsonError(400, "recipient_missing", "Add a lead alert email first.");
  }

  try {
    const result = await sendLeadAlert(
      {
        name: "BYTEX test alert",
        phone: "964700000000",
        plan: "SMTP test",
        locale: "ar",
        source: "/admin/settings",
        utm: null,
        createdAt: new Date(),
      },
      recipient,
    );
    if (result !== "sent") {
      return jsonError(
        503,
        "smtp_unavailable",
        "SMTP is not configured or the recipient is invalid.",
      );
    }
    return Response.json({ ok: true });
  } catch {
    console.error("SMTP test alert delivery failed.");
    return jsonError(502, "smtp_failed", "The test alert could not be sent.");
  }
}
