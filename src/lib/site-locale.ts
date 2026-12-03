export const siteLocales = ["ar", "en"] as const;

export type SiteLocale = (typeof siteLocales)[number];

export function localizedPagePath(slug: string, locale: SiteLocale): string {
  const path = slug === "home" ? "" : `/${slug}`;
  return locale === "en" ? `/en${path}` || "/en" : path || "/";
}

export function otherLocale(locale: SiteLocale): SiteLocale {
  return locale === "ar" ? "en" : "ar";
}
