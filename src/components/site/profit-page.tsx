import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getPage } from "@/lib/content/get-page";
import {
  firstNonEmptySeoValue,
  publicPageMetadata,
  publicStructuredData,
} from "@/lib/seo";
import type { SiteLocale } from "@/lib/site-locale";
import { westernizeDigits } from "./types";
import { HomeFooter, HomeHeader } from "./home-chrome-server";
import { SiteWhatsApp } from "./chrome";
import { MotionEnhancements, PageMotion } from "./motion-enhancements";
import PublicAnalytics from "./public-analytics";
import ProfitCalculatorClient from "./profit-calculator-client";

const profitTitles: Record<SiteLocale, string> = {
  ar: "تبيع هواية… بس تعرف شكد تربح فعلاً؟",
  en: "You sell a lot… but do you know what you really earn?",
};

const profitDescriptions: Record<SiteLocale, string> = {
  ar: "احسب ربحك الصافي بعد التوصيل والراجع والإعلانات — بدقيقة وببلاش.",
  en: "Calculate your net profit after delivery, returns, and ads — in a minute, for free.",
};

export async function getProfitMetadata(locale: SiteLocale): Promise<Metadata> {
  const data = await getPage("home", locale);
  if (!data) return {};

  return publicPageMetadata({
    locale,
    slug: "profit",
    title: profitTitles[locale],
    description:
      firstNonEmptySeoValue(profitDescriptions[locale]) ??
      data.settings?.defaultSeoDescription ??
      profitDescriptions[locale],
    image: data.settings?.ogImageUrl,
    maintenanceMode: data.settings?.maintenanceMode,
  });
}

export async function ProfitPage({ locale }: { locale: SiteLocale }) {
  const data = await getPage("home", locale);
  if (!data) notFound();

  const displayData = westernizeDigits({
    ...data,
    page: {
      ...data.page,
      slug: "profit",
      title: profitTitles[locale],
    },
  });

  if (displayData.settings?.maintenanceMode) {
    const english = locale === "en";
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#07131f] px-6 text-center text-[#e8f1f7]">
        <div className="max-w-xl">
          <p className="font-brand text-sm font-bold tracking-[0.2em] text-teal">
            BYTEX
          </p>
          <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-6xl">
            {english ? "Coming soon" : "قريبًا"}
          </h1>
          <p className="mt-4 text-base leading-8 text-paper/70">
            {english
              ? "We are updating the site. Please check back shortly."
              : "نعمل على تحديث الموقع. يرجى العودة قريبًا."}
          </p>
        </div>
      </main>
    );
  }

  const structuredData = JSON.stringify(
    publicStructuredData({
      whatsappNumber: displayData.settings?.whatsappNumber,
      email: displayData.settings?.email,
      socialLinks: displayData.settings?.socialLinks,
    }),
  ).replace(/</gu, "\\u003c");
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <PageMotion>
      <div className="site-shell min-h-[100dvh] bg-[#07131f] text-[#e8f1f7]">
        <MotionEnhancements />
        <script
          nonce={nonce}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: structuredData }}
        />
        <PublicAnalytics
          pixelId={displayData.settings?.metaPixelId}
          locale={displayData.locale}
        />
        <HomeHeader data={displayData} />
        <main aria-label={displayData.page.title}>
          <ProfitCalculatorClient
            locale={locale}
            whatsappNumber={
              displayData.settings?.whatsappNumber?.replace(/\D/gu, "") ?? ""
            }
          />
        </main>
        <HomeFooter data={displayData} />
        <SiteWhatsApp data={displayData} />
      </div>
    </PageMotion>
  );
}
