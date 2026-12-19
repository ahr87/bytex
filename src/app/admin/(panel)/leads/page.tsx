import Link from "next/link";
import LeadManager from "@/app/admin/ui/lead-manager";
import SellerLeadManager from "@/app/admin/ui/seller-lead-manager";
import { requireAdminPage } from "@/lib/admin/auth";

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const admin = await requireAdminPage();
  const query = await searchParams;
  const sellerView = query.view === "seller";

  return (
    <>
      <h1 className="admin-page-title">
        {sellerView ? "طلبات حاسبة الربح" : "طلبات عروض الأسعار"}
      </h1>
      <p className="admin-page-subtitle">
        تابع الحالات وسجّل الملاحظات. يمكن للمالك تنزيل ملفات CSV.
      </p>
      <nav className="admin-inline" aria-label="نوع الطلبات">
        <Link
          className={`admin-button ${sellerView ? "admin-button-secondary" : ""}`}
          href="/admin/leads"
          aria-current={sellerView ? undefined : "page"}
        >
          عروض الأسعار
        </Link>
        <Link
          className={`admin-button ${sellerView ? "" : "admin-button-secondary"}`}
          href="/admin/leads?view=seller"
          aria-current={sellerView ? "page" : undefined}
        >
          حاسبة الربح
        </Link>
      </nav>
      {sellerView ? (
        <SellerLeadManager isOwner={admin.role === "owner"} />
      ) : (
        <LeadManager isOwner={admin.role === "owner"} />
      )}
    </>
  );
}
