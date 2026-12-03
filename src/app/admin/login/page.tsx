import Link from "next/link";
import LoginForm from "@/app/admin/ui/login-form";
import { hasOwner } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const ownerExists = await hasOwner();
  return (
    <div className="admin-auth-wrap">
      <div className="admin-auth-card">
        <div className="admin-auth-logo" aria-label="BYTEX">
          BYTEX<span>.</span>
        </div>
        <section className="admin-card">
          <h1 className="admin-page-title">تسجيل دخول الإدارة</h1>
          <p className="admin-page-subtitle">
            سجّل الدخول باستخدام حساب الإدارة ورمز التحقق الثنائي.
          </p>
          <LoginForm />
          {!ownerExists ? (
            <p className="admin-muted" style={{ marginTop: 18, textAlign: "center" }}>
              <Link href="/admin/setup">إعداد حساب المالك الأول</Link>
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
}
