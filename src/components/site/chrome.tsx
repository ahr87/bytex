import Link from "next/link";
import { localizedPagePath } from "@/lib/site-locale";
import type { SiteData } from "./types";
import { pageHref } from "./types";

function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="h-9 w-9 shrink-0"
      fill="none"
      viewBox="0 0 40 40"
    >
      <rect
        fill={inverse ? "#f7f9fb" : "#10233a"}
        height="23"
        rx="3"
        width="6"
        x="5"
        y="6"
      />
      <path
        d="M16 31V16l13-8v15"
        stroke="#19b3a6"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="5"
      />
      <path
        d="m24 12 5-4 5 4"
        stroke="#19b3a6"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
      />
      <rect fill="#e4483a" height="5" rx="1.5" width="5" x="25" y="29" />
      <rect fill="#e4483a" height="5" rx="1.5" width="5" x="32" y="29" />
    </svg>
  );
}

function wordmark(siteName: string, locale: SiteData["locale"]) {
  const english = siteName.split("|")[0]?.trim() || siteName;
  const arabic = locale === "ar" ? siteName.split("|")[1]?.trim() : undefined;
  return (
    <span className="flex items-center gap-2" dir="ltr">
      <BrandMark />
      <span className="font-brand text-[1.45rem] font-bold tracking-[-0.075em] text-ink">
        {english}
      </span>
      {arabic ? (
        <span className="text-sm font-medium text-teal-deep" dir="rtl">
          {arabic}
        </span>
      ) : null}
    </span>
  );
}

export function SiteHeader({ data }: { data: SiteData }) {
  const settings = data.settings;
  const contact = data.navigation.find((item) => item.slug === "contact");
  const mainNavigation = data.navigation.filter(
    (item) => item.slug !== "privacy" && item.slug !== "terms",
  );
  return (
    <header className="relative z-10 border-b border-ink/10 bg-paper">
      <div className="mx-auto flex w-full max-w-site flex-col gap-4 px-page py-4 lg:flex-row lg:items-center lg:justify-between">
        <Link
          href={localizedPagePath("home", data.locale)}
          aria-label={settings?.siteName ?? data.page.title}
          className="flex min-h-11 items-center self-start no-underline"
        >
          {wordmark(settings?.siteName ?? data.page.title, data.locale)}
        </Link>
        <nav
          aria-label={settings?.siteName ?? data.page.title}
          className="flex min-h-11 max-w-full flex-wrap items-center gap-x-5 gap-y-0 pb-1 text-sm font-medium text-ink/75 lg:justify-center"
        >
          {mainNavigation.map((item) => (
            <Link
              key={item.slug}
              href={pageHref(item.slug, data.locale)}
              aria-current={data.page.slug === item.slug ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center whitespace-nowrap ${
                data.page.slug === item.slug ? "text-ink" : "text-ink/75"
              }`}
            >
              {item.title}
            </Link>
          ))}
        </nav>
        {contact && settings?.primaryCtaText ? (
          <Link
            href={pageHref(contact.slug, data.locale)}
            className="inline-flex min-h-11 items-center justify-center self-start rounded-full bg-ink px-5 text-sm font-semibold text-paper no-underline lg:self-auto"
          >
            {settings.primaryCtaText}
          </Link>
        ) : null}
      </div>
    </header>
  );
}

export function SiteFooter({ data }: { data: SiteData }) {
  const settings = data.settings;
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto grid max-w-site gap-10 px-page py-12 md:grid-cols-[1.1fr_1fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <BrandMark inverse />
            <div
              className="font-brand text-2xl font-bold tracking-[-0.075em]"
              dir="ltr"
            >
              {settings?.siteName?.split("|")[0]?.trim() ?? data.page.title}
            </div>
          </div>
          <div className="flex flex-col items-start gap-2 text-sm text-paper/70">
            {settings?.email ? (
              <a
                className="min-h-11 py-2 text-inherit"
                href={`mailto:${settings.email}`}
              >
                {settings.email}
              </a>
            ) : null}
            {settings?.whatsappNumber ? (
              <a
                className="min-h-11 py-2 text-inherit"
                href={`https://wa.me/${settings.whatsappNumber}`}
                rel="noreferrer"
                target="_blank"
              >
                <bdi dir="ltr">{settings.whatsappNumber}</bdi>
              </a>
            ) : null}
            {settings?.ecommerceLicenseNumber?.trim() ? (
              <span>
                {data.locale === "en"
                  ? "E-commerce licence"
                  : "رقم إجازة التجارة الإلكترونية"}
                :{" "}
                <bdi dir="ltr">{settings.ecommerceLicenseNumber.trim()}</bdi>
              </span>
            ) : null}
          </div>
        </div>
        <nav
          aria-label={settings?.siteName ?? data.page.title}
          className="flex flex-wrap items-center gap-x-5 gap-y-1"
        >
          {data.navigation.map((item) => (
            <Link
              key={item.slug}
              href={pageHref(item.slug, data.locale)}
              className="flex min-h-11 items-center text-sm text-paper/75 no-underline"
            >
              {item.title}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

export function SiteWhatsApp({
  data,
  hideOnMobile = false,
}: {
  data: SiteData;
  hideOnMobile?: boolean;
}) {
  const number = data.settings?.whatsappNumber?.replace(/\D/g, "");
  const message = data.settings?.primaryCtaText;
  if (!number || !message) return null;

  return (
    <a
      aria-label={message}
      className={`fixed bottom-5 start-5 z-50 ${hideOnMobile ? "hidden sm:inline-flex" : "inline-flex"} h-12 w-12 items-center justify-center rounded-full bg-teal text-ink shadow-lg outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink`}
      href={`https://wa.me/${number}?text=${encodeURIComponent(message)}`}
      rel="noreferrer"
      target="_blank"
      title={message}
    >
      <svg
        aria-hidden="true"
        className="h-6 w-6"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path
          d="M20.4 11.7a8.6 8.6 0 0 1-12.7 7.5l-4.4 1.2 1.2-4.3a8.6 8.6 0 1 1 15.9-4.4Z"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.7"
        />
        <path
          d="M8.2 8.1c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.4-.1.6l-.5.6c-.2.2-.2.4 0 .6.4.7 1.1 1.4 1.9 1.8.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.7-.1l1.6.8c.3.1.4.3.4.5 0 .5-.2 1-.6 1.3-.4.4-1.1.6-1.8.4-1.1-.3-2.3-.9-3.4-2-1.2-1.1-1.9-2.3-2.2-3.4-.2-.7 0-1.4.4-1.9.2-.1.4-.1.6 0Z"
          fill="currentColor"
        />
      </svg>
    </a>
  );
}
