import InviteAcceptForm from "@/app/admin/ui/invite-accept-form";

export default function AdminInvitePage() {
  return (
    <div className="admin-auth-wrap">
      <div className="admin-auth-card">
        <div className="admin-auth-logo" aria-label="BYTEX">
          BYTEX<span>.</span>
        </div>
        <section className="admin-card">
          <h1 className="admin-page-title">تفعيل دعوة المحرر</h1>
          <p className="admin-page-subtitle">
            أنشئ حسابك باستخدام البريد الذي استلم رابط الدعوة.
          </p>
          <InviteAcceptForm />
        </section>
      </div>
    </div>
  );
}
