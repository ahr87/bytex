"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  localizedPagePath,
  otherLocale,
  type SiteLocale,
} from "@/lib/site-locale";
import type { SiteData } from "./types";
import { asRecord, asText, pageHref } from "./types";

export function HomeHeader({ data }: { data: SiteData }) {
  const hero = data.homeChrome.find((section) => section.type === "hero");
  const heroContent = asRecord(hero?.content);
  const isHome = data.page.slug === "home";
  const homePath = localizedPagePath("home", data.locale);
  const navItems = [
    ["why_bytex", "why"],
    ["process_steps", "how"],
    ["tech_stack", "tech"],
    ["security", "security"],
    ["pricing", "pricing"],
  ].flatMap(([type, id]) => {
    const section = data.homeChrome.find((item) => item.type === type);
    const content = asRecord(section?.content);
    const label = asText(content.navLabel);
    return label
      ? [{ label, href: isHome ? `#${id}` : `${homePath}#${id}` }]
      : [];
  });
  const menuLinks = Array.isArray(heroContent.mobileMenuLinks)
    ? heroContent.mobileMenuLinks
        .map((item) => asRecord(item))
        .filter((item) => asText(item.text) && asText(item.href))
        .map((item) => {
          const href = asText(item.href);
          const homePath = localizedPagePath("home", data.locale);
          const routeSlug = href.replace(/^\/(?:en\/)?/, "").split("/")[0];
          return {
            label: asText(item.text),
            href: href.startsWith("#")
              ? isHome
                ? href
                : `${homePath}${href}`
              : href.startsWith("/")
                ? pageHref(routeSlug || "home", data.locale)
                : href,
          };
        })
    : [];
  const [open, setOpen] = useState(false);
  const [introActive, setIntroActive] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);
  const closeForNavigation = useCallback(() => setOpen(false), []);
  const menuOpenLabel = asText(heroContent.menuOpenLabel);
  const menuCloseLabel = asText(heroContent.menuCloseLabel);
  const menuLabel =
    asText(heroContent.menuLabel) || data.settings?.siteName || data.page.title;
  const cta = asRecord(heroContent.primaryCta);
  const heroSectionId = data.homeChrome.find(
    (section) => section.type === "hero",
  )?.id;
  const mobileCtaText = asText(heroContent.mobileCtaText) || asText(cta.text);
  const skipIntroLabel = asText(heroContent.skipIntroLabel);
  const brandName =
    data.settings?.siteName.split("|")[0]?.trim() ?? data.page.title;
  const whatsappNumber = data.settings?.whatsappNumber.replace(/\D/g, "");
  const whatsappHref = (message: string) =>
    whatsappNumber
      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
      : asText(cta.href);
  const instagramUrl = data.settings?.instagramUrl;
  const instagramHandle = instagramUrl
    ? instagramUrl.match(/instagram\.com\/([^/?#]+)/i)?.[1]
    : undefined;

  useEffect(() => {
    setDocumentLocale(data.locale);
  }, [data.locale]);

  useEffect(() => {
    if (
      !skipIntroLabel ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const introKey = "bytex-logo-intro-seen";
    try {
      if (window.sessionStorage.getItem(introKey)) return;
      window.sessionStorage.setItem(introKey, "1");
    } catch {
      return;
    }
    let timer = 0;
    const frame = window.requestAnimationFrame(() => {
      setIntroActive(true);
      timer = window.setTimeout(() => setIntroActive(false), 1100);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (timer) window.clearTimeout(timer);
    };
  }, [skipIntroLabel]);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add("menu-locked");
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove("menu-locked");
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  return (
    <>
      <header className="relative z-30 mx-auto flex max-w-[1304px] items-center justify-between gap-5 px-5 py-4 sm:px-8 sm:py-5">
        <div className="relative flex shrink-0 items-center gap-3">
          <Link
            href={homePath}
            aria-label={data.settings?.siteName ?? data.page.title}
            className="flex items-center gap-3 text-paper no-underline"
          >
            <Image
              src="/brand/bytex-icon.svg"
              alt=""
              width={40}
              height={40}
              className={introActive ? "logo-intro" : ""}
            />
            <BrandWordmark name={brandName} className="text-2xl" />
          </Link>
          {introActive ? (
            <button
              type="button"
              onClick={() => setIntroActive(false)}
              className="intro-skip absolute end-0 top-full z-20 mt-1 whitespace-nowrap rounded-full border border-white/15 bg-[#07131f]/90 px-3 py-1 text-xs text-[#cfe0ea]"
            >
              {skipIntroLabel}
            </button>
          ) : null}
        </div>
        <nav
          aria-label={data.settings?.siteName ?? data.page.title}
          className="glass-surface hidden items-center gap-1 rounded-full p-1.5 min-[900px]:flex"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm text-[#cfe0ea] no-underline transition-transform hover:-translate-y-0.5"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-3">
          <LanguageSwitch
            className="hidden min-h-9 min-w-10 items-center justify-center rounded-full border border-white/15 px-3 text-xs font-bold text-[#cfe0ea] no-underline hover:border-teal hover:text-white min-[900px]:inline-flex"
            locale={data.locale}
            slug={data.page.slug}
          />
          {asText(cta.text) && asText(cta.href) ? (
            <a
              href={whatsappHref(asText(cta.text))}
              data-analytics-cta=""
              data-analytics-section-id={heroSectionId}
              target="_blank"
              rel="noreferrer"
              className="hidden min-h-11 items-center rounded-full bg-teal px-5 text-sm font-bold text-[#04201d] no-underline transition-transform hover:-translate-y-0.5 min-[900px]:inline-flex"
            >
              {asText(cta.text)}
            </a>
          ) : null}
          <button
            ref={triggerRef}
            type="button"
            className="glass-surface flex h-12 w-12 items-center justify-center rounded-2xl text-white min-[900px]:hidden"
            aria-expanded={open}
            aria-label={
              open ? menuCloseLabel || menuLabel : menuOpenLabel || menuLabel
            }
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </header>
      {open ? (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={menuLabel}
          className="fixed inset-0 z-50 flex min-h-[100dvh] flex-col overflow-y-auto bg-[#07131f] px-6 pb-7 pt-5 text-white md:px-10"
        >
          <div
            aria-hidden="true"
            className="hero-glow glow-drift pointer-events-none absolute -start-32 -top-28 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(25,179,166,.35),transparent_66%)]"
          />
          <div className="relative flex items-center justify-between">
            <BrandWordmark name={brandName} className="text-xl" />
            <button
              ref={closeRef}
              type="button"
              aria-label={menuCloseLabel}
              onClick={close}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[.06] text-white"
            >
              <CloseIcon />
            </button>
          </div>
          <nav
            aria-label={menuLabel}
            className="relative flex flex-col gap-1 pt-8"
          >
            <span
              dir={data.locale === "en" ? "ltr" : "rtl"}
              className="mb-3 text-xs font-bold tracking-[.12em] text-teal"
            >
              {asText(heroContent.menuLabel)}
            </span>
            {menuLinks.map((item, index) => (
              <a
                key={`${item.href}-${item.label}`}
                href={item.href}
                onClick={closeForNavigation}
                style={{
                  animationDelay: `${index * 70}ms`,
                  animationName:
                    data.locale === "en" ? "menu-link-in-ltr" : "menu-link-in",
                }}
                className="menu-link-in flex min-h-[68px] items-center justify-between border-b border-white/[.08] py-3 text-[clamp(1.8rem,8vw,2.35rem)] font-bold text-white no-underline"
              >
                <span>{item.label}</span>
                <span
                  dir="ltr"
                  className="font-brand text-xs font-medium text-[#7f98aa]"
                >
                  0{index + 1}
                </span>
              </a>
            ))}
          </nav>
          <div className="relative mt-auto flex justify-center">
            <LanguageSwitch
              className="inline-flex min-h-10 min-w-12 items-center justify-center rounded-full border border-white/15 px-4 text-xs font-bold text-[#cfe0ea] no-underline"
              locale={data.locale}
              slug={data.page.slug}
              onNavigate={closeForNavigation}
            />
          </div>
          {whatsappNumber && mobileCtaText ? (
            <a
              href={whatsappHref(mobileCtaText)}
              data-analytics-cta=""
              data-analytics-section-id={heroSectionId}
              onClick={closeForNavigation}
              target="_blank"
              rel="noreferrer"
              className="relative mt-3 block rounded-2xl bg-teal px-5 py-4 text-center font-bold text-[#04201d] no-underline"
            >
              {mobileCtaText}
            </a>
          ) : null}
          <div
            className="relative mt-4 flex justify-center gap-4 text-xs text-[#7f98aa]"
            dir="ltr"
          >
            {data.settings?.email ? (
              <a
                className="text-inherit"
                href={`mailto:${data.settings.email}`}
                onClick={closeForNavigation}
              >
                {data.settings.email}
              </a>
            ) : null}
            {instagramUrl ? (
              <a
                className="text-inherit"
                href={instagramUrl}
                onClick={closeForNavigation}
                target="_blank"
                rel="noreferrer"
              >
                @{instagramHandle ?? instagramUrl}
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

export function HomeFooter({ data }: { data: SiteData }) {
  const ctaSection = data.homeChrome.find(
    (section) => section.type === "cta_band",
  );
  const supportHours = asText(asRecord(ctaSection?.content).supportHours);
  const brandName =
    data.settings?.siteName.split("|")[0]?.trim() ?? data.page.title;
  const legalLinks = data.navigation.filter(
    (item) => item.slug === "privacy" || item.slug === "terms",
  );
  return (
    <footer className="mx-auto flex max-w-[1240px] flex-col gap-7 px-6 pb-8 pt-10 text-[#8aa3b5] sm:px-8 sm:pt-12">
      <Link
        href={localizedPagePath("home", data.locale)}
        aria-label={data.settings?.siteName ?? data.page.title}
        className="block text-center no-underline"
        dir="ltr"
      >
        <BrandWordmark
          name={brandName}
          outlined
          className="justify-center text-[clamp(4rem,17vw,15.625rem)] leading-[.85] tracking-[.12em]"
        />
      </Link>
      <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-5 text-center text-xs sm:flex-row sm:text-sm">
        {supportHours ? <span>{supportHours}</span> : null}
        <nav
          aria-label={data.settings?.siteName ?? data.page.title}
          className="flex flex-wrap justify-center gap-2"
        >
          {legalLinks.map((item, index) => (
            <span key={item.slug} className="inline-flex gap-2">
              {index ? <span aria-hidden="true">·</span> : null}
              <Link
                href={pageHref(item.slug, data.locale)}
                className="text-inherit no-underline hover:text-teal"
              >
                {item.title}
              </Link>
            </span>
          ))}
        </nav>
        <LanguageSwitch
          className="inline-flex min-h-9 min-w-12 items-center justify-center rounded-full border border-white/15 px-3 text-xs font-bold text-[#cfe0ea] no-underline hover:border-teal hover:text-white"
          locale={data.locale}
          slug={data.page.slug}
        />
        {data.settings?.metaPixelId &&
        /^\d{1,30}$/u.test(data.settings.metaPixelId) ? (
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new Event("bytex:open-cookie-settings"))
            }
            className="border-0 bg-transparent p-0 text-inherit underline underline-offset-4 hover:text-teal"
          >
            {data.locale === "en"
              ? "Cookie settings"
              : "إعدادات ملفات الارتباط"}
          </button>
        ) : null}
        {data.settings?.email ? (
          <a
            dir="ltr"
            className="text-inherit no-underline"
            href={`mailto:${data.settings.email}`}
          >
            {data.settings.email}
          </a>
        ) : null}
        {data.settings?.ecommerceLicenseNumber?.trim() ? (
          <span>
            {data.locale === "en"
              ? "E-commerce licence"
              : "رقم إجازة التجارة الإلكترونية"}
            :{" "}
            <bdi dir="ltr">
              {data.settings.ecommerceLicenseNumber.trim()}
            </bdi>
          </span>
        ) : null}
      </div>
    </footer>
  );
}

function LanguageSwitch({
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

  const rememberChoice = () => {
    setDocumentLocale(targetLocale);
    rememberLocaleChoice(targetLocale);
    onNavigate?.();
  };

  return (
    <Link
      href={localizedPagePath(slug, targetLocale)}
      lang={targetLocale}
      onClick={rememberChoice}
      data-preferred={preferredLocale === targetLocale ? "true" : undefined}
      aria-label={`Switch to ${targetLocale === "en" ? "English" : "Arabic"}`}
      className={className}
    >
      {locale === "ar" ? "EN" : "عربي"}
    </Link>
  );
}

function setDocumentLocale(locale: SiteLocale) {
  const root = document.documentElement;
  root.lang = locale;
  root.dir = locale === "en" ? "ltr" : "rtl";
  const fontVariable = locale === "en" ? "--font-inter" : "--font-arabic";
  const fontFamily = getComputedStyle(root).getPropertyValue(fontVariable);
  if (fontFamily) document.body.style.fontFamily = fontFamily;
}

function rememberLocaleChoice(locale: SiteLocale) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `bytex_locale=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event("bytex-locale-change"));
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

function BrandWordmark({
  name,
  className,
  outlined = false,
}: {
  name: string;
  className?: string;
  outlined?: boolean;
}) {
  const base = name.toUpperCase().endsWith("X") ? name.slice(0, -1) : name;
  return (
    <span
      className={`inline-flex font-brand font-extrabold ${outlined ? "wordmark-outline" : "text-white"} ${className ?? ""}`}
      dir="ltr"
    >
      <span>{base}</span>
      <span className={outlined ? "wordmark-outline-x" : "text-teal"}>X</span>
    </span>
  );
}

function MenuIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M4 7h16M4 12h10M4 17h16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}
