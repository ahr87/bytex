import { createHash } from "node:crypto";
import { isIP } from "node:net";

export const analyticsEventNames = [
  "page_view",
  "whatsapp_click",
  "quote_calculator_used",
  "profit_calculator_used",
  "quote_submitted",
  "seller_lead_submitted",
  "cta_click",
  "language_switch",
] as const;

export type AnalyticsEventName = (typeof analyticsEventNames)[number];
export type DeviceClass = "mobile" | "tablet" | "desktop";

const botPattern =
  /bot|crawler|spider|slurp|headless|preview|facebookexternalhit|whatsapp|telegrambot|bingpreview|monitoring|uptime|lighthouse|pagespeed/i;

export function createDailyVisitorHash(
  ipAddress: string,
  userAgent: string,
  date: Date,
  serverSecret: string,
) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Baghdad",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  const day = `${values.year}-${values.month}-${values.day}`;
  const dailySalt = createHash("sha256")
    .update(`${serverSecret}:${day}`)
    .digest();
  return createHash("sha256")
    .update(dailySalt)
    .update(ipAddress)
    .update("\0")
    .update(userAgent)
    .digest("hex");
}

export function createWindowRateLimitKey(
  ipAddress: string,
  scope: string,
  windowStartMs: number,
  serverSecret: string,
) {
  return createHash("sha256")
    .update(`${serverSecret}:${scope}:${windowStartMs}:${ipAddress}`)
    .digest("hex");
}

export function resolveClientIp(headers: Headers) {
  const direct =
    headers.get("cf-connecting-ip") ??
    headers.get("x-real-ip") ??
    headers.get("x-client-ip");
  if (direct && isIP(direct.trim())) return direct.trim();

  const forwarded = headers.get("x-forwarded-for");
  if (!forwarded) return null;
  const addresses = forwarded
    .split(",")
    .map((address) => address.trim())
    .filter((address) => isIP(address));
  return addresses.at(-1) ?? null;
}

export function isBotUserAgent(userAgent: string) {
  return botPattern.test(userAgent);
}

export function isPrefetchRequest(headers: Headers) {
  const purpose = [
    headers.get("purpose"),
    headers.get("sec-purpose"),
    headers.get("x-middleware-prefetch"),
  ]
    .filter(Boolean)
    .join(" ");
  return (
    headers.has("next-router-prefetch") ||
    headers.get("x-nextjs-data") === "1" ||
    /\bprefetch\b/i.test(purpose)
  );
}

export function isIgnoredAnalyticsRequest(input: {
  path: string;
  userAgent: string;
  headers: Headers;
  isAdmin: boolean;
}) {
  const path = input.path.split(/[?#]/, 1)[0];
  return (
    input.isAdmin ||
    path === "/admin" ||
    path.startsWith("/admin/") ||
    path === "/api" ||
    path.startsWith("/api/") ||
    isBotUserAgent(input.userAgent) ||
    isPrefetchRequest(input.headers)
  );
}

export function normalizeAnalyticsPath(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  if (path.length > 500 || /[\u0000-\u001f\u007f]/u.test(path)) return null;
  const pathname = path.split(/[?#]/, 1)[0];
  return pathname || "/";
}

export function getReferrerHost(referrer: string | null | undefined) {
  if (!referrer || referrer.length > 2048) return null;
  try {
    return new URL(referrer).hostname.toLowerCase().slice(0, 253) || null;
  } catch {
    return null;
  }
}

export function getDeviceClass(userAgent: string): DeviceClass {
  if (/ipad|tablet|kindle|silk|playbook/i.test(userAgent)) return "tablet";
  if (/android/i.test(userAgent) && !/mobile/i.test(userAgent)) return "tablet";
  if (/mobile|iphone|ipod|android|windows phone/i.test(userAgent)) {
    return "mobile";
  }
  return "desktop";
}

export function normalizeIraqiPhone(phone: string) {
  const westernDigits = phone.replace(/[٠-٩۰-۹]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
  });
  const digits = westernDigits.replace(/\D/g, "");
  if (/^07\d{9}$/u.test(digits)) return `964${digits.slice(1)}`;
  if (/^9647\d{9}$/u.test(digits)) return digits;
  if (/^7\d{9}$/u.test(digits)) return `964${digits}`;
  return null;
}
