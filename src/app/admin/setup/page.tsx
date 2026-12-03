import { notFound } from "next/navigation";
import { hasOwner } from "@/lib/admin/auth";
import OwnerSetupForm from "@/app/admin/ui/owner-setup-form";

export const dynamic = "force-dynamic";

export default async function OwnerSetupPage() {
  if (await hasOwner()) notFound();

  const configured =
    Boolean(process.env.OWNER_EMAIL) && Boolean(process.env.ADMIN_SETUP_TOKEN);

  return (
    <div className="admin-auth-wrap">
      <div className="admin-auth-card">
        <div className="admin-auth-logo" aria-label="BYTEX">
          BYTEX<span>.</span>
        </div>
        <section className="admin-card">
          <h1 className="admin-page-title">إنشاء حساب المالك</h1>
          <p className="admin-page-subtitle">
            هذه الخطوة متاحة مرة واحدة فقط قبل إنشاء أول حساب مالك.
          </p>
          {configured ? (
            <OwnerSetupForm />
          ) : (
            <p className="admin-notice" role="status">
              أضف OWNER_EMAIL و ADMIN_SETUP_TOKEN إلى Replit Secrets لفتح إعداد
              حساب المالك. لا تظهر قيم الأسرار على هذه الصفحة.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
