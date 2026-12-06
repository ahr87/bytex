import { headers } from "next/headers";
import type { SiteLocale } from "@/lib/site-locale";

export default async function NotFound() {
  const locale: SiteLocale =
    (await headers()).get("x-bytex-locale") === "en" ? "en" : "ar";
  const english = locale === "en";
  return (
    <main
      className="grid min-h-screen place-items-center bg-ink px-page py-section text-paper"
      dir={english ? "ltr" : "rtl"}
    >
      <div className="mx-auto max-w-site text-center">
        <p className="font-brand text-sm font-bold tracking-[0.2em] text-teal">
          BYTEX
        </p>
        <h1 className="mt-5 text-3xl font-bold sm:text-5xl">
          {english ? "Page not found" : "الصفحة غير موجودة"}
        </h1>
        <p className="mt-4 text-paper/70">
          {english
            ? "The page may have moved or the address may be incorrect."
            : "ربما نُقلت الصفحة أو أن العنوان غير صحيح."}
        </p>
        <a
          href={english ? "/en" : "/"}
          className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-teal px-6 font-bold text-ink"
        >
          {english ? "Return home" : "العودة إلى الرئيسية"}
        </a>
      </div>
    </main>
  );
}
