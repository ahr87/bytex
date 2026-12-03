import LeadManager from "@/app/admin/ui/lead-manager";
import { requireAdminPage } from "@/lib/admin/auth";

export default async function AdminLeadsPage() {
  await requireAdminPage();

  return (
    <>
      <h1 className="admin-page-title">طلبات عروض الأسعار</h1>
      <p className="admin-page-subtitle">
        تابع الحالات وسجّل الملاحظات. لن يرسل النظام رسائل تلقائية.
      </p>
      <LeadManager />
    </>
  );
}
