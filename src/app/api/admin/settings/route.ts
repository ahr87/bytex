import { eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { auditLog, siteSettings } from "@/db/schema";
import { createJsonDiff } from "@/lib/admin/audit";
import { requireAdminApi } from "@/lib/admin/auth";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";
import { isValidAlertRecipient } from "@/lib/analytics/lead-alerts";
import { isValidMetaPixelId } from "@/lib/analytics/meta";

export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  siteName: z.string().trim().min(1).max(120),
  whatsappNumber: z.string().trim().max(40),
  email: z.string().trim().max(254),
  instagramUrl: z.string().trim().max(500),
  defaultSeoTitle: z.string().trim().max(250),
  defaultSeoDescription: z.string().trim().max(1000),
  defaultSeoTitleEn: z.string().trim().max(250),
  defaultSeoDescriptionEn: z.string().trim().max(1000),
  ogImageUrl: z.string().trim().max(1000),
  ogImageUrlEn: z.string().trim().max(1000),
  metaPixelId: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .refine((value) => !value || isValidMetaPixelId(value)),
  leadAlertEmail: z
    .string()
    .trim()
    .max(254)
    .refine((value) => value === "" || isValidAlertRecipient(value)),
  ecommerceLicenseNumber: z.string().trim().max(100),
  socialLinks: z.record(z.string(), z.string().trim().max(500)),
  primaryCtaText: z.string().trim().max(120),
  primaryCtaTextEn: z.string().trim().max(120),
  maintenanceMode: z.boolean(),
});

export async function GET(request: Request) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;

  const [settings] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.id, 1))
    .limit(1);
  if (!settings)
    return jsonError(404, "not_configured", "Site settings are missing.");
  return Response.json({ settings });
}

export async function PUT(request: Request) {
  const access = await requireAdminApi(request, { ownerOnly: true });
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }

  const parsed = settingsSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      400,
      "invalid_settings",
      "Review the site settings and try again.",
    );
  }

  const after = await db.transaction(async (tx) => {
    const [before] = await tx
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.id, 1))
      .limit(1);
    const [updated] = await tx
      .insert(siteSettings)
      .values({ id: 1, ...parsed.data })
      .onConflictDoUpdate({
        target: siteSettings.id,
        set: parsed.data,
      })
      .returning();

    await tx.insert(auditLog).values({
      adminId: access.identity.userId,
      action: "update",
      entity: "site_settings",
      entityId: "1",
      diff: createJsonDiff(before ?? null, updated),
    });
    return updated;
  });

  revalidateTag("page:ar:home", "max");
  revalidateTag("page:en:home", "max");
  revalidatePath("/");
  revalidatePath("/en");
  return Response.json({ ok: true, settings: after });
}
