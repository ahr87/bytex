import { headers } from "next/headers";
import { SitePage } from "@/components/site/site-page";
import { getPage } from "@/lib/content/get-page";
import type { SiteLocale } from "@/lib/site-locale";

export const dynamic = "force-dynamic";

export default async function NotFound() {
  const locale: SiteLocale =
    (await headers()).get("x-bytex-locale") === "en" ? "en" : "ar";
  const data = await getPage("not-found", locale).catch(() => null);
  if (!data) {
    return (
      <main
        className="min-h-screen bg-ink px-page py-section text-paper"
        dir={locale === "en" ? "ltr" : "rtl"}
      >
        <h1 className="mx-auto max-w-site text-3xl font-bold">
          {locale === "en" ? "404 — Page not found" : "404"}
        </h1>
      </main>
    );
  }

  return <SitePage data={data} />;
}
