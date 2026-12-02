import type { SiteData } from "./types";
import { SiteFooter, SiteHeader, SiteWhatsApp } from "./chrome";
import { SectionView } from "./sections";
import { westernizeDigits } from "./types";

export function SitePage({
  data,
  formStatus,
}: {
  data: SiteData;
  formStatus?: "sent" | "invalid" | "error";
}) {
  const displayData = westernizeDigits(data);
  const firstSection = displayData.sections[0];
  const hasPageHeading =
    firstSection?.type === "hero" || firstSection?.type === "rich_text";
  return (
    <div className="min-h-[100dvh] bg-paper text-ink" dir="rtl">
      <SiteHeader data={displayData} />
      <main aria-label={displayData.page.title}>
        {!hasPageHeading ? (
          <section className="bg-ink px-page py-section-compact text-paper">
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
            formStatus={formStatus}
          />
        ))}
      </main>
      <SiteFooter data={displayData} />
      <SiteWhatsApp data={displayData} />
    </div>
  );
}
