import type { getPage } from "@/lib/content/get-page";
import { localizedPagePath, type SiteLocale } from "@/lib/site-locale";

export type SiteData = NonNullable<Awaited<ReturnType<typeof getPage>>>;
export type SiteSection = SiteData["sections"][number];
export type SectionContent = Record<string, unknown>;

export function asRecord(value: unknown): SectionContent {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as SectionContent)
    : {};
}

export function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function asTextList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export function asRecordList(value: unknown): SectionContent[] {
  return Array.isArray(value) ? value.map(asRecord) : [];
}

export function westernizeDigits<T>(value: T): T {
  if (typeof value === "string") {
    return value.replace(/[٠-٩۰-۹]/g, (digit) => {
      const code = digit.charCodeAt(0);
      return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
    }) as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => westernizeDigits(item)) as T;
  }

  if (value instanceof Date || value === null || typeof value !== "object") {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, westernizeDigits(item)]),
  ) as T;
}

export function formatIqd(value: number, locale: SiteLocale = "ar"): string {
  const amount = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(value);
  return locale === "en" ? `IQD ${amount}` : `${amount} د.ع`;
}

export function pageHref(slug: string, locale: SiteLocale = "ar"): string {
  return localizedPagePath(slug, locale);
}
