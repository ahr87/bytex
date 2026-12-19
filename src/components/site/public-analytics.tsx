"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  buildMetaFbc,
  readMetaAttributionCookies,
} from "@/lib/analytics/meta-cookies";

type ConsentChoice = "accepted" | "rejected";
type ClientEventName =
  | "page_view"
  | "whatsapp_click"
  | "quote_calculator_used"
  | "profit_calculator_used"
  | "quote_submitted"
  | "seller_lead_submitted"
  | "cta_click"
  | "language_switch";

type TrackDetail = {
  eventName: ClientEventName;
  eventId?: string;
  path?: string;
  sectionId?: number;
  locale?: "ar" | "en";
};

type PixelFunction = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  push?: PixelFunction;
  loaded?: boolean;
  version?: string;
};

declare global {
  interface Window {
    fbq?: PixelFunction;
    _fbq?: PixelFunction;
    __bytexPixelId?: string;
  }
}

const consentCookieName = "bytex_marketing_consent";
const consentEventName = "bytex:open-cookie-settings";
const analyticsEventName = "bytex:analytics-track";

function validPixelId(pixelId: string | null | undefined) {
  return Boolean(pixelId && /^\d{1,30}$/u.test(pixelId));
}

function readConsentCookie(): ConsentChoice | null {
  const match = document.cookie.match(
    /(?:^|;\s*)bytex_marketing_consent=(accepted|rejected)(?:;|$)/u,
  );
  return match?.[1] === "accepted" || match?.[1] === "rejected"
    ? match[1]
    : null;
}

function saveConsentCookie(choice: ConsentChoice) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${consentCookieName}=${choice}; Path=/; Max-Age=15552000; SameSite=Lax${secure}`;
}

function saveMetaCookie(name: "_fbp" | "_fbc", value: string) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; Path=/; Max-Age=7776000; SameSite=Lax${secure}`;
}

function clearMetaCookies() {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  for (const name of ["_fbp", "_fbc"] as const) {
    document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  }
}

function storeLandingFbc() {
  if (readMetaAttributionCookies(document.cookie).fbc) return;
  const fbclid = new URLSearchParams(window.location.search).get("fbclid");
  if (!fbclid) return;
  const fbc = buildMetaFbc(fbclid, Date.now());
  if (fbc) saveMetaCookie("_fbc", fbc);
}

function removeMetaPixel() {
  document.getElementById("bytex-meta-pixel")?.remove();
  if (window.__bytexPixelId) {
    delete window.fbq;
    delete window._fbq;
    delete window.__bytexPixelId;
  }
}

function initializeMetaPixel(pixelId: string) {
  if (!validPixelId(pixelId)) return;
  if (window.__bytexPixelId === pixelId && window.fbq) return;
  removeMetaPixel();

  const pixel: PixelFunction = Object.assign(
    (...args: unknown[]) => {
      pixel.queue ??= [];
      pixel.queue.push(args);
    },
    { queue: [] as unknown[][], push: undefined as unknown as PixelFunction },
  );
  pixel.push = pixel;
  pixel.loaded = true;
  pixel.version = "2.0";
  window.fbq = pixel;
  window._fbq = pixel;
  window.__bytexPixelId = pixelId;

  const script = document.createElement("script");
  script.id = "bytex-meta-pixel";
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
  pixel("init", pixelId);
}

function pixelEventName(eventName: ClientEventName) {
  if (eventName === "page_view") return "PageView";
  if (eventName === "whatsapp_click") return "Contact";
  if (eventName === "profit_calculator_used") return "ViewContent";
  if (
    eventName === "quote_submitted" ||
    eventName === "seller_lead_submitted"
  ) {
    return "Lead";
  }
  return null;
}

function sendBeaconEvent(payload: {
  eventName: ClientEventName;
  eventId: string;
  path: string;
  locale: string;
  sectionId?: number;
}) {
  const body = JSON.stringify({
    ...payload,
    ...readMetaAttributionCookies(document.cookie),
    utmSource: new URLSearchParams(window.location.search).get("utm_source"),
    utmMedium: new URLSearchParams(window.location.search).get("utm_medium"),
    utmCampaign: new URLSearchParams(window.location.search).get(
      "utm_campaign",
    ),
  });
  const blob = new Blob([body], { type: "application/json" });
  try {
    if (navigator.sendBeacon("/api/track", blob)) return;
  } catch {
    // Fall back to fetch when sendBeacon is unavailable or rejects the payload.
  }
  void fetch("/api/track", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
    credentials: "same-origin",
  }).catch(() => undefined);
}

function createEventId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
    /[xy]/gu,
    (character) => {
      const random = Math.floor(Math.random() * 16);
      return (character === "x" ? random : (random & 0x3) | 0x8).toString(16);
    },
  );
}

export function dispatchPublicAnalyticsEvent(detail: TrackDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<TrackDetail>(analyticsEventName, { detail }),
  );
}

export default function PublicAnalytics({
  pixelId,
  locale,
}: {
  pixelId: string | null | undefined;
  locale: "ar" | "en";
}) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<ConsentChoice | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(true);
  const [bannerOpen, setBannerOpen] = useState(false);
  const queuedEvents = useRef<TrackDetail[]>([]);
  const pageEventId = useRef("");
  const lastTrackedPath = useRef<string | null>(null);
  const calculatorTracked = useRef(false);
  const profitCalculatorTracked = useRef(false);
  const enabledPixelId = validPixelId(pixelId) ? pixelId : null;

  const track = useCallback(
    (detail: TrackDetail) => {
      if (!ready) {
        queuedEvents.current.push(detail);
        return;
      }
      if (isAdmin) return;
      if (
        !detail.path &&
        (pathname.startsWith("/admin") || pathname.startsWith("/api"))
      ) {
        return;
      }
      const eventId = detail.eventId || createEventId();
      const path = detail.path || window.location.pathname;
      sendBeaconEvent({
        eventName: detail.eventName,
        eventId,
        path,
        locale: detail.locale ?? locale,
        ...(detail.sectionId ? { sectionId: detail.sectionId } : {}),
      });

      const metaEvent = pixelEventName(detail.eventName);
      if (consent !== "rejected" && enabledPixelId && metaEvent && window.fbq) {
        window.fbq("track", metaEvent, {}, { eventID: eventId });
      }
      return eventId;
    },
    [consent, enabledPixelId, isAdmin, locale, pathname, ready],
  );

  useEffect(() => {
    if (!ready) return;
    const pending = queuedEvents.current.splice(0);
    if (!isAdmin) {
      pending.forEach((detail) => track(detail));
    }
  }, [isAdmin, ready, track]);

  useEffect(() => {
    const choice = readConsentCookie();
    fetch("/api/track/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Analytics status is unavailable.");
        const data = (await response.json()) as { isAdmin?: boolean };
        setConsent(choice);
        setIsAdmin(data.isAdmin !== false);
        setBannerOpen(
          enabledPixelId !== null && !choice && data.isAdmin === false,
        );
      })
      .catch(() => {
        setIsAdmin(true);
        setBannerOpen(false);
      })
      .finally(() => setReady(true));
  }, [enabledPixelId]);

  useEffect(() => {
    if (!ready || !enabledPixelId || isAdmin || consent === "rejected") return;
    storeLandingFbc();
  }, [consent, enabledPixelId, isAdmin, pathname, ready]);

  useEffect(() => {
    if (!enabledPixelId || isAdmin || !ready) {
      removeMetaPixel();
      return;
    }
    if (consent !== "rejected") {
      initializeMetaPixel(enabledPixelId);
      if (pageEventId.current && window.fbq) {
        window.fbq("track", "PageView", {}, { eventID: pageEventId.current });
      }
    } else if (consent === "rejected") {
      removeMetaPixel();
    }
  }, [consent, enabledPixelId, isAdmin, ready]);

  useEffect(() => {
    if (
      !ready ||
      isAdmin ||
      pathname.startsWith("/admin") ||
      pathname.startsWith("/api") ||
      pathname === "/_not-found" ||
      lastTrackedPath.current === pathname
    ) {
      return;
    }
    lastTrackedPath.current = pathname;
    const eventId = track({ eventName: "page_view", path: pathname });
    if (eventId) pageEventId.current = eventId;
  }, [isAdmin, pathname, ready, track]);

  useEffect(() => {
    if (!enabledPixelId) return;
    const openSettings = () => setBannerOpen(true);
    window.addEventListener(consentEventName, openSettings);
    return () => window.removeEventListener(consentEventName, openSettings);
  }, [enabledPixelId]);

  useEffect(
    () => () => {
      window.setTimeout(() => {
        if (
          window.location.pathname.startsWith("/admin") ||
          window.location.pathname.startsWith("/api")
        ) {
          removeMetaPixel();
        }
      }, 0);
    },
    [],
  );

  useEffect(() => {
    const onCustomTrack = (event: Event) => {
      const detail = (event as CustomEvent<TrackDetail>).detail;
      if (!detail) return;
      if (detail?.eventName === "quote_calculator_used") {
        if (calculatorTracked.current) return;
        calculatorTracked.current = true;
      }
      if (detail?.eventName === "profit_calculator_used") {
        if (profitCalculatorTracked.current) return;
        profitCalculatorTracked.current = true;
      }
      track(detail);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;

      if (
        /^https?:\/\/(?:www\.)?wa\.me\//iu.test(link.href) ||
        /^https?:\/\/(?:api\.|www\.)?whatsapp\.com\//iu.test(link.href)
      ) {
        track({ eventName: "whatsapp_click" });
        return;
      }
      if (link.hasAttribute("lang")) {
        const targetLocale = link.lang === "en" ? "en" : "ar";
        if (targetLocale !== document.documentElement.lang) {
          track({
            eventName: "language_switch",
            path: link.pathname,
            locale: targetLocale,
          });
          return;
        }
      }
      if (!link.hasAttribute("data-analytics-cta")) return;
      const section = link.closest<HTMLElement>("[data-analytics-section-id]");
      const sectionId = Number(section?.dataset.analyticsSectionId);
      if (Number.isSafeInteger(sectionId) && sectionId > 0) {
        track({ eventName: "cta_click", sectionId });
      }
    };
    const onCalculatorChange = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement)) return;
      if (
        !target.closest("[data-analytics-calculator]") ||
        !["radio", "checkbox"].includes(target.type) ||
        calculatorTracked.current
      ) {
        return;
      }
      calculatorTracked.current = true;
      track({ eventName: "quote_calculator_used" });
    };

    window.addEventListener(analyticsEventName, onCustomTrack);
    document.addEventListener("click", onClick, true);
    document.addEventListener("change", onCalculatorChange, true);
    return () => {
      window.removeEventListener(analyticsEventName, onCustomTrack);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("change", onCalculatorChange, true);
    };
  }, [track]);

  const chooseConsent = (choice: ConsentChoice) => {
    saveConsentCookie(choice);
    setConsent(choice);
    if (choice === "rejected") {
      removeMetaPixel();
      clearMetaCookies();
    }
    setBannerOpen(false);
  };

  if (!enabledPixelId || !ready || isAdmin || !bannerOpen) return null;

  const english = locale === "en";
  const privacyPath = english ? "/en/privacy" : "/privacy";
  return (
    <aside
      aria-label={english ? "Cookie settings" : "إعدادات ملفات الارتباط"}
      className="fixed inset-x-3 bottom-3 z-[90] mx-auto max-w-3xl rounded-2xl border border-white/15 bg-[#0b1b29] p-4 text-[#e8f1f7] shadow-2xl sm:inset-x-6 sm:bottom-5 sm:flex sm:items-center sm:gap-5 sm:p-5"
      style={{
        paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="min-w-0 flex-1 text-sm leading-6">
        <p className="m-0 font-semibold">
          {english ? "Your privacy choices" : "خيارات الخصوصية"}
        </p>
        <p className="mb-1 mt-1 text-[#c1d0da]">
          {english
            ? "We use cookies for analytics and advertising measurement. Reject to opt out; ignoring this notice keeps measurement on."
            : "نستخدم ملفات الارتباط للتحليلات وقياس الإعلانات. اختر رفض لإيقافهما؛ تجاهل التنبيه يبقي القياس مفعّلًا."}
        </p>
        <a
          href={privacyPath}
          className="text-teal underline underline-offset-4"
        >
          {english ? "Privacy policy" : "سياسة الخصوصية"}
        </a>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-0 sm:w-56">
        <button
          type="button"
          onClick={() => chooseConsent("accepted")}
          className="min-h-11 rounded-xl border border-teal bg-teal px-4 font-semibold text-[#04201d]"
        >
          {english ? "Agree" : "موافق"}
        </button>
        <button
          type="button"
          onClick={() => chooseConsent("rejected")}
          className="min-h-11 rounded-xl border border-white/30 bg-white/5 px-4 font-semibold text-white"
        >
          {english ? "Reject" : "رفض"}
        </button>
      </div>
    </aside>
  );
}
