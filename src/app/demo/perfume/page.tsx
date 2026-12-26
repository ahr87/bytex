import type { Metadata } from "next";
import { Aref_Ruqaa, Readex_Pro } from "next/font/google";
import { redirect } from "next/navigation";
import { PerfumeStore } from "@/components/demo/perfume/store";
import PublicAnalytics from "@/components/site/public-analytics";
import { getPage } from "@/lib/content/get-page";

export const dynamic = "force-dynamic";

// Used only by this storefront, so the main site never downloads them.
const displayFont = Aref_Ruqaa({
  subsets: ["arabic", "latin"],
  weight: "700",
  display: "swap",
  variable: "--demo-display",
});
const bodyFont = Readex_Pro({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--demo-body",
});

export const metadata: Metadata = {
  title: "نموذج متجر العطور | بايتكس",
  description:
    "تسوّق في متجر عطور تجريبي كامل: اختر العطر، أضفه للسلة، وأكمل طلبًا بالدفع عند الاستلام.",
  alternates: { canonical: "/demo/perfume" },
  // An invented shop should not show up in search as if it sold perfume.
  robots: { index: false, follow: true },
  openGraph: {
    title: "نموذج متجر العطور | بايتكس",
    description: "جرّب متجر عطور كامل، واكتب اسم متجرك عليه.",
    url: "/demo/perfume",
    images: [
      { url: "/demo/perfume/cover.webp", alt: "واجهة نموذج متجر العطور" },
    ],
  },
};

export default async function PerfumeDemoPage() {
  const data = await getPage("work", "ar");
  if (data?.settings?.maintenanceMode) redirect("/");
  return (
    <div className={`${displayFont.variable} ${bodyFont.variable}`}>
      <PublicAnalytics pixelId={data?.settings?.metaPixelId} locale="ar" />
      <PerfumeStore
        whatsappNumber={
          data?.settings?.whatsappNumber.replace(/\D/gu, "") ?? ""
        }
      />
    </div>
  );
}
