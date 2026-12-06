"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { SiteLocale } from "@/lib/site-locale";
import { LocaleSwitch } from "./locale-switch";

type MobileMenuLink = {
  label: string;
  href: string;
};

type MobileMenuProps = {
  brandNode: ReactNode;
  locale: SiteLocale;
  slug: string;
  menuLinks: MobileMenuLink[];
  menuLabel: string;
  menuOpenLabel: string;
  menuCloseLabel: string;
  mobileCtaText: string;
  mobileCtaHref: string;
  heroSectionId?: number;
  email?: string | null;
  instagramUrl?: string | null;
  instagramHandle?: string;
};

export function MobileMenu({
  brandNode,
  locale,
  slug,
  menuLinks,
  menuLabel,
  menuOpenLabel,
  menuCloseLabel,
  mobileCtaText,
  mobileCtaHref,
  heroSectionId,
  email,
  instagramUrl,
  instagramHandle,
}: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);
  const closeForNavigation = useCallback(() => setOpen(false), []);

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
            {brandNode}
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
              dir={locale === "en" ? "ltr" : "rtl"}
              className="mb-3 text-xs font-bold tracking-[.12em] text-teal"
            >
              {menuLabel}
            </span>
            {menuLinks.map((item, index) => (
              <a
                key={`${item.href}-${item.label}`}
                href={item.href}
                onClick={closeForNavigation}
                style={{
                  animationDelay: `${index * 70}ms`,
                  animationName:
                    locale === "en" ? "menu-link-in-ltr" : "menu-link-in",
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
            <LocaleSwitch
              className="inline-flex min-h-10 min-w-12 items-center justify-center rounded-full border border-white/15 px-4 text-xs font-bold text-[#cfe0ea] no-underline"
              locale={locale}
              slug={slug}
              onNavigate={closeForNavigation}
            />
          </div>
          {mobileCtaText && mobileCtaHref ? (
            <a
              href={mobileCtaHref}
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
            {email ? (
              <a
                className="text-inherit"
                href={`mailto:${email}`}
                onClick={closeForNavigation}
              >
                {email}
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
