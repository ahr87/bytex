import type { SiteData } from "./types";
import { SiteWhatsApp } from "./chrome";
import { SectionView } from "./sections";
import { westernizeDigits } from "./types";
import { HomePage } from "./home-page";
import { HomeFooter, HomeHeader } from "./home-chrome-server";
import { DeferredMotionEnhancements } from "./deferred-motion-enhancements";
import { AdminE2ENavigation } from "./admin-e2e-navigation";
import PublicAnalytics from "./public-analytics";
import { publicStructuredData } from "@/lib/seo";

type SitePageViewProps = {
  data: SiteData;
  nonce?: string;
  showAdminE2ENavigation?: boolean;
  includeStructuredData?: boolean;
};

export function SitePageView({
  data,
  nonce,
  showAdminE2ENavigation = false,
  includeStructuredData = true,
}: SitePageViewProps) {
  const displayData = westernizeDigits(data);
  const structuredData = JSON.stringify(
    publicStructuredData({
      whatsappNumber: displayData.settings?.whatsappNumber,
      email: displayData.settings?.email,
      socialLinks: displayData.settings?.socialLinks,
    }),
  ).replace(/</gu, "\\u003c");
  if (displayData.settings?.maintenanceMode) {
    const english = displayData.locale === "en";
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
  const structuredDataScript = includeStructuredData ? (
    <script
      nonce={nonce}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: structuredData }}
    />
  ) : null;
  if (displayData.page.slug === "home" && displayData.homeChrome.length > 0) {
    return (
      <div
        className="min-h-[100dvh]"
        data-page-motion=""
        style={{ viewTransitionName: "page-content" }}
      >
        <DeferredMotionEnhancements />
        {structuredDataScript}
        <PublicAnalytics
          pixelId={displayData.settings?.metaPixelId}
          locale={displayData.locale}
        />
        {showAdminE2ENavigation ? <AdminE2ENavigation /> : null}
        <HomePage data={displayData} />
      </div>
    );
  }
  const firstSection = displayData.sections[0];
  const hasPageHeading =
    firstSection?.type === "hero" || firstSection?.type === "rich_text";
  return (
    <div
      className="min-h-[100dvh]"
      data-page-motion=""
      style={{ viewTransitionName: "page-content" }}
    >
      <DeferredMotionEnhancements />
      <div className="site-shell min-h-[100dvh] bg-[#07131f] text-[#e8f1f7]">
        {structuredDataScript}
        <PublicAnalytics
          pixelId={displayData.settings?.metaPixelId}
          locale={displayData.locale}
        />
        <HomeHeader data={displayData} />
        <main aria-label={displayData.page.title}>
          {!hasPageHeading ? (
            <section className="bg-[#07131f] px-page py-section-compact text-paper">
              <div className="mx-auto max-w-site">
                <h1 className="max-w-4xl text-4xl font-bold leading-[1.35] tracking-[-0.04em] sm:text-6xl">
                  {displayData.page.title}
                </h1>
              </div>
            </section>
          ) : null}
          {displayData.sections.map((section) => (
            <div
              key={section.id}
              className="contents"
              data-analytics-section-id={section.id}
            >
              <SectionView section={section} data={displayData} />
            </div>
          ))}
        </main>
        <HomeFooter data={displayData} />
        <SiteWhatsApp data={displayData} />
      </div>
    </div>
  );
}
