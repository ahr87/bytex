import type { Metadata } from "next";
import { Lalezar, Rubik } from "next/font/google";
import { redirect } from "next/navigation";
import { FashionStore } from "@/components/demo/fashion/store";
import PublicAnalytics from "@/components/site/public-analytics";
import { getPage } from "@/lib/content/get-page";

export const dynamic = "force-dynamic";

// Used only by this storefront, so the main site never downloads them.
const displayFont = Lalezar({
  subsets: ["arabic", "latin"],
  weight: "400",
  display: "swap",
  variable: "--demo-display",
});
const bodyFont = Rubik({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--demo-body",
});

export const metadata: Metadata = {
  title: "نموذج متجر الأزياء | بايتكس",
  description:
    "تسوّق في متجر أزياء تجريبي كامل: اختر الإطلالة رجالي أو نسائي، اعرف مقاسك، وأكمل طلبًا بالدفع عند الاستلام.",
  alternates: { canonical: "/demo/fashion" },
  // An invented shop should not show up in search as if it sold clothes.
  robots: { index: false, follow: true },
  openGraph: {
    title: "نموذج متجر الأزياء | بايتكس",
    description: "جرّب متجر أزياء كامل، واكتب اسم متجرك عليه.",
    url: "/demo/fashion",
    images: [
      { url: "/demo/fashion/cover.webp", alt: "واجهة نموذج متجر الأزياء" },
    ],
  },
};

export default async function FashionDemoPage() {
  const data = await getPage("work", "ar");
  if (data?.settings?.maintenanceMode) redirect("/");
  return (
    <div className={`${displayFont.variable} ${bodyFont.variable}`}>
      <PublicAnalytics pixelId={data?.settings?.metaPixelId} locale="ar" />
      <FashionStore
        whatsappNumber={
          data?.settings?.whatsappNumber.replace(/\D/gu, "") ?? ""
        }
      />
    </div>
  );
}
