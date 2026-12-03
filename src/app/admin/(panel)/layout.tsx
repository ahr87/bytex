import Link from "next/link";
import type { ReactNode } from "react";
import AdminLogoutButton from "@/app/admin/ui/logout-button";
import { requireAdminPage } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const identity = await requireAdminPage();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          BYTEX<span>.</span>
        </div>
        <nav className="admin-nav" aria-label="التنقل الإداري">
          <Link href="/admin">الرئيسية</Link>
          <Link href="/admin/pages">الصفحات</Link>
          <Link href="/admin/catalog/plans">الباقات والمحتوى</Link>
          <Link href="/admin/media">مكتبة الصور</Link>
          <Link href="/admin/leads">الطلبات</Link>
          {identity.role === "owner" ? (
            <>
              <Link href="/admin/settings">إعدادات الموقع</Link>
              <Link href="/admin/users">المستخدمون والدعوات</Link>
            </>
          ) : null}
          <Link href="/" target="_blank" rel="noreferrer">
            فتح الموقع
          </Link>
        </nav>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <p>
            {identity.name} · {identity.role === "owner" ? "مالك" : "محرر"}
          </p>
          <AdminLogoutButton />
        </header>
        <div className="admin-content">{children}</div>
      </main>
    </div>
  );
}
