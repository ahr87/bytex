import AdminUsers from "@/app/admin/ui/admin-users";
import { requireAdminPage } from "@/lib/admin/auth";

export default async function AdminUsersPage() {
  await requireAdminPage({ ownerOnly: true });

  return (
    <>
      <h1 className="admin-page-title">المستخدمون والدعوات</h1>
      <p className="admin-page-subtitle">
        أدر صلاحيات الإدارة وأنشئ روابط دعوة للمحررين.
      </p>
      <AdminUsers />
    </>
  );
}
