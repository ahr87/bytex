"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  localizedPagePath,
  otherLocale,
  type SiteLocale,
} from "@/lib/site-locale";

export function LocaleSwitch({
  locale,
  slug,
  className,
  onNavigate,
}: {
  locale: SiteLocale;
  slug: string;
  className: string;
  onNavigate?: () => void;
}) {
  const targetLocale = otherLocale(locale);
  const preferredLocale = useSyncExternalStore(
    subscribePreferredLocale,
    readPreferredLocale,
    () => null,
  );
  const label = locale === "ar" ? "EN" : "عربي";

  const rememberChoice = () => {
    const root = document.documentElement;
    root.lang = targetLocale;
    root.dir = targetLocale === "en" ? "ltr" : "rtl";
    const fontVariable =
      targetLocale === "en" ? "--font-inter" : "--font-arabic";
    const fontFamily = getComputedStyle(root).getPropertyValue(fontVariable);
    if (fontFamily) document.body.style.fontFamily = fontFamily;

    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `bytex_locale=${targetLocale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    window.dispatchEvent(new Event("bytex-locale-change"));
    onNavigate?.();
  };

  return (
    <Link
      href={localizedPagePath(slug, targetLocale)}
      lang={targetLocale}
      onClick={rememberChoice}
      data-preferred={preferredLocale === targetLocale ? "true" : undefined}
      aria-label={
        locale === "ar" ? "EN — Switch to English" : "عربي — Switch to Arabic"
      }
      className={className}
    >
      {label}
    </Link>
  );
}

function readPreferredLocale(): SiteLocale | null {
  const saved = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith("bytex_locale="))
    ?.split("=")[1];
  return saved === "ar" || saved === "en" ? saved : null;
}

function subscribePreferredLocale(onChange: () => void) {
  window.addEventListener("bytex-locale-change", onChange);
  return () => window.removeEventListener("bytex-locale-change", onChange);
}
