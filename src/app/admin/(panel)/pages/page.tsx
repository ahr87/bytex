import PageManager from "@/app/admin/ui/page-manager";
import { requireAdminPage } from "@/lib/admin/auth";

export default async function AdminPagesPage() {
  await requireAdminPage();

  return (
    <>
      <h1 className="admin-page-title">الصفحات والمحتوى</h1>
      <p className="admin-page-subtitle">
        عدّل كل لغة كمسودة مستقلة، وراجعها قبل نشرها على الموقع.
      </p>
      <PageManager />
    </>
  );
}
