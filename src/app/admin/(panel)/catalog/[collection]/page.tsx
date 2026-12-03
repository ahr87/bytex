import { notFound } from "next/navigation";
import CollectionManager from "@/app/admin/ui/collection-manager";
import { isCollectionName } from "@/lib/admin/collections";
import { requireAdminPage } from "@/lib/admin/auth";

const titles = {
  plans: "الباقات",
  addons: "الإضافات",
  faqs: "الأسئلة الشائعة",
  portfolio: "معرض الأعمال",
  testimonials: "آراء العملاء",
} as const;

export const dynamic = "force-dynamic";

export default async function AdminCollectionPage({
  params,
}: {
  params: Promise<{ collection: string }>;
}) {
  await requireAdminPage();
  const { collection } = await params;
  if (!isCollectionName(collection)) notFound();

  return (
    <>
      <h1 className="admin-page-title">{titles[collection]}</h1>
      <p className="admin-page-subtitle">
        تعديلات المحررين محفوظة كمسودات مستقلة عن الموقع المنشور.
      </p>
      <CollectionManager collection={collection} />
    </>
  );
}
