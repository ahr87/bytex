import { and, count, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { events, leads, pages } from "@/db/schema";

export default async function AdminDashboardPage() {
  const [[pageViews], [whatsappClicks], [leadCount], [publishedPages]] =
    await Promise.all([
      db
        .select({ value: count() })
        .from(events)
        .where(eq(events.type, "page_view")),
      db
        .select({ value: count() })
        .from(events)
        .where(eq(events.type, "whatsapp_click")),
      db.select({ value: count() }).from(leads),
      db
        .select({ value: count() })
        .from(pages)
        .where(and(eq(pages.published, true), isNull(pages.deletedAt))),
    ]);

  const cards = [
    { label: "مشاهدات الصفحات المسجلة", value: pageViews?.value ?? 0 },
    { label: "نقرات واتساب المسجلة", value: whatsappClicks?.value ?? 0 },
    { label: "طلبات عروض الأسعار", value: leadCount?.value ?? 0 },
    { label: "صفحات منشورة", value: publishedPages?.value ?? 0 },
  ];

  return (
    <>
      <h1 className="admin-page-title">لوحة الإدارة</h1>
      <p className="admin-page-subtitle">
        ملخص مباشر من بيانات الموقع الحالية. الأرقام المسجلة فقط تظهر هنا.
      </p>
      <div className="admin-grid">
        {cards.map((card) => (
          <section className="admin-stat" key={card.label}>
            <span>{card.label}</span>
            <strong dir="ltr">{String(card.value)}</strong>
          </section>
        ))}
      </div>
      <section className="admin-card" style={{ marginTop: 20 }}>
        <h2>حالة المحتوى</h2>
        <p className="admin-muted">
          تعديلات المحتوى ستُحفظ كمسودات منفصلة عن الموقع المنشور، ولن تظهر
          للزوار قبل النشر الصريح.
        </p>
      </section>
    </>
  );
}
