import SettingsForm from "@/app/admin/ui/settings-form";
import { requireAdminPage } from "@/lib/admin/auth";

export default async function AdminSettingsPage() {
  await requireAdminPage({ ownerOnly: true });
  const r2Configured = Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET &&
      process.env.R2_PUBLIC_URL,
  );

  return (
    <>
      <h1 className="admin-page-title">إعدادات الموقع</h1>
      <p className="admin-page-subtitle">
        إعدادات التواصل وSEO، بالإضافة إلى تفعيل شاشة الصيانة.
      </p>
      <SettingsForm r2Configured={r2Configured} />
    </>
  );
}
