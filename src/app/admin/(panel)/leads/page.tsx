import LeadManager from "@/app/admin/ui/lead-manager";
import { requireAdminPage } from "@/lib/admin/auth";

export default async function AdminLeadsPage() {
  const admin = await requireAdminPage();

  return (
    <>
      <h1 className="admin-page-title">طلبات عروض الأسعار</h1>
      <p className="admin-page-subtitle">
        تابع الحالات وسجّل الملاحظات. يمكن للمالك تفعيل تنبيهات البريد من
        الإعدادات.
      </p>
      <LeadManager isOwner={admin.role === "owner"} />
    </>
  );
}
