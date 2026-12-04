import type { Metadata } from "next";
import { localizedPagePath, type SiteLocale } from "@/lib/site-locale";

export function firstNonEmptySeoValue(
  ...values: Array<string | null | undefined>
) {
  return values
    .find((value) => typeof value === "string" && value.trim())
    ?.trim();
}

export function localizedAlternates(
  slug: string,
  locale: SiteLocale,
): Metadata["alternates"] {
  return {
    canonical: localizedPagePath(slug, locale),
    languages: {
      ar: localizedPagePath(slug, "ar"),
      en: localizedPagePath(slug, "en"),
      "x-default": localizedPagePath(slug, "ar"),
    },
  };
}

export function localizedOpenGraph(locale: SiteLocale) {
  return {
    locale: locale === "en" ? "en_US" : "ar_IQ",
    alternateLocale: [locale === "en" ? "ar_IQ" : "en_US"],
  };
}
