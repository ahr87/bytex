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

export function publicPageMetadata(input: {
  locale: SiteLocale;
  slug: string;
  title: string;
  description: string;
  image?: string | null;
  maintenanceMode?: boolean;
}): Metadata {
  const description =
    firstNonEmptySeoValue(input.description) ??
    (input.locale === "en"
      ? "Custom online stores for sellers in Iraq."
      : "متاجر إلكترونية مخصصة للبائعين في العراق.");
  const image =
    firstNonEmptySeoValue(input.image) ?? `/brand/og/${input.locale}.png`;
  const path = localizedPagePath(input.slug, input.locale);
  const defaultImage = image === `/brand/og/${input.locale}.png`;
  const socialImage = {
    url: image,
    alt: input.title,
    ...(defaultImage ? { width: 1200, height: 630 } : {}),
  };

  return {
    title: input.title,
    description,
    alternates: localizedAlternates(input.slug, input.locale),
    robots: input.maintenanceMode
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      ...localizedOpenGraph(input.locale),
      title: input.title,
      description,
      siteName: "BYTEX",
      url: path,
      images: [socialImage],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description,
      images: [image],
    },
  };
}

export function publicStructuredData(settings: {
  whatsappNumber?: string | null;
  email?: string | null;
  socialLinks?: Record<string, string> | null;
}) {
  const siteUrl = new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://bytexiq.com",
  );
  const socialLinks = Object.values(settings.socialLinks ?? {}).flatMap(
    (value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" ? [url.toString()] : [];
      } catch {
        return [];
      }
    },
  );
  const phone = settings.whatsappNumber?.replace(/\D/gu, "");
  const email = settings.email?.trim();

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "BYTEX",
        url: siteUrl.origin,
        logo: new URL("/brand/bytex-icon.svg", siteUrl).toString(),
        ...(socialLinks.length ? { sameAs: socialLinks } : {}),
        ...(phone || email
          ? {
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "customer support",
                availableLanguage: ["ar", "en"],
                ...(phone ? { telephone: `+${phone}` } : {}),
                ...(email ? { email } : {}),
              },
            }
          : {}),
      },
      {
        "@type": "WebSite",
        name: "BYTEX",
        url: siteUrl.origin,
      },
    ],
  };
}
