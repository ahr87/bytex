import { redirect } from "next/navigation";
import TwoFactorSetup from "@/app/admin/ui/two-factor-setup";
import { requireAdminPage } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function TwoFactorPage() {
  const identity = await requireAdminPage({ allowTwoFactorSetup: true });
  if (identity.twoFactorEnabled) redirect("/admin");

  return (
    <div className="admin-auth-wrap">
      <div className="admin-auth-card">
        <div className="admin-auth-logo" aria-label="BYTEX">
          BYTEX<span>.</span>
        </div>
        <section className="admin-card">
          <h1 className="admin-page-title">تفعيل التحقق بخطوتين</h1>
          <p className="admin-page-subtitle">
            استخدم تطبيق مصادقة لإضافة رمز مؤقت عند كل تسجيل دخول. لا نرسل
            رموزًا عبر البريد أو الرسائل.
          </p>
          <TwoFactorSetup />
        </section>
      </div>
    </div>
  );
}
