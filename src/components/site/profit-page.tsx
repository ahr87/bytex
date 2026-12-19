import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getPage } from "@/lib/content/get-page";
import type { ProfitCalculatorContent } from "@/lib/content/section-schemas";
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

export async function getProfitMetadata(locale: SiteLocale): Promise<Metadata> {
  const data = await getPage("profit", locale);
  if (!data) return {};

  return publicPageMetadata({
    locale,
    slug: "profit",
    title:
      firstNonEmptySeoValue(data.page.seoTitle, data.page.title) ??
      data.page.title,
    description:
      firstNonEmptySeoValue(
        data.page.seoDescription,
        data.settings?.defaultSeoDescription,
      ) ?? "",
    image: firstNonEmptySeoValue(
      data.page.ogImageUrl,
      data.settings?.ogImageUrl,
    ),
    maintenanceMode: data.settings?.maintenanceMode,
  });
}

export async function ProfitPage({ locale }: { locale: SiteLocale }) {
  const data = await getPage("profit", locale);
  if (!data) notFound();
  const calculatorSection = data.sections.find(
    (section) =>
      section.type === "rich_text" &&
      "profitCalculator" in section.content,
  );
  if (!calculatorSection) notFound();

  const displayData = westernizeDigits(data);
  const displayCalculatorSection = displayData.sections.find(
    (section) =>
      section.type === "rich_text" &&
      "profitCalculator" in section.content,
  );
  if (!displayCalculatorSection) notFound();
  const sectionContent = displayCalculatorSection.content as Record<
    string,
    unknown
  >;
  const copy = {
    ...(sectionContent.profitCalculator as Record<string, unknown>),
    title: sectionContent.title,
    subtitle: sectionContent.body,
  } as ProfitCalculatorContent;

  if (displayData.settings?.maintenanceMode) {
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#07131f] px-6 text-center text-[#e8f1f7]">
        <div className="max-w-xl">
          <p className="font-brand text-sm font-bold tracking-[0.2em] text-teal">
            BYTEX
          </p>
          <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-6xl">
            {copy.maintenanceTitle}
          </h1>
          <p className="mt-4 text-base leading-8 text-paper/70">
            {copy.maintenanceDescription}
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
            copy={copy}
          />
        </main>
        <HomeFooter data={displayData} />
        <SiteWhatsApp data={displayData} hideOnMobile />
      </div>
    </PageMotion>
  );
}
