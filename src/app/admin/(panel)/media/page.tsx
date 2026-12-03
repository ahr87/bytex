import MediaManager from "@/app/admin/ui/media-manager";
import { requireAdminPage } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  await requireAdminPage();
  const r2Configured = Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET &&
      process.env.R2_PUBLIC_URL,
  );

  return (
    <>
      <h1 className="admin-page-title">مكتبة الصور</h1>
      <p className="admin-page-subtitle">
        اختر الصور الحالية أو أدرج صورًا مخزنة في المكتبة.
      </p>
      <MediaManager r2Configured={r2Configured} />
    </>
  );
}
