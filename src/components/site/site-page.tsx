import type { SiteData } from "./types";
import { SiteWhatsApp } from "./chrome";
import { SectionView } from "./sections";
import { westernizeDigits } from "./types";
import { HomePage } from "./home-page";
import { HomeFooter, HomeHeader } from "./home-chrome";
import { MotionEnhancements, PageMotion } from "./motion-enhancements";

export function SitePage({ data }: { data: SiteData }) {
  const displayData = westernizeDigits(data);
  if (displayData.page.slug === "home" && displayData.homeChrome.length > 0) {
    return (
      <PageMotion>
        <MotionEnhancements />
        <HomePage data={displayData} />
      </PageMotion>
    );
  }
  const firstSection = displayData.sections[0];
  const hasPageHeading =
    firstSection?.type === "hero" || firstSection?.type === "rich_text";
  return (
    <PageMotion>
      <div
        className="site-shell min-h-[100dvh] bg-[#07131f] text-[#e8f1f7]"
        dir="rtl"
      >
        <MotionEnhancements />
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
            <SectionView
              key={section.id}
              section={section}
              data={displayData}
            />
          ))}
        </main>
        <HomeFooter data={displayData} />
        <SiteWhatsApp data={displayData} />
      </div>
    </PageMotion>
  );
}
