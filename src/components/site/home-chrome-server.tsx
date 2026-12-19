import Image from "next/image";
import Link from "next/link";
import { localizedPagePath } from "@/lib/site-locale";
import { asRecord, asText, pageHref, type SiteData } from "./types";
import { CookieSettingsButton } from "./cookie-settings-button";
import { LocaleSwitch } from "./locale-switch";
import { LogoIntro } from "./logo-intro";
import { MobileMenu } from "./mobile-menu";

type MenuLink = {
  label: string;
  href: string;
};

export function HomeHeader({ data }: { data: SiteData }) {
  const hero = data.homeChrome.find((section) => section.type === "hero");
  const heroContent = asRecord(hero?.content);
  const isHome = data.page.slug === "home";
  const homePath = localizedPagePath("home", data.locale);
  const sectionNavItems: MenuLink[] = [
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
  const calculatorPage = data.navigation.find((item) => item.slug === "profit");
  const calculatorLink = calculatorPage
    ? {
        label: calculatorPage.title,
        href: localizedPagePath("profit", data.locale),
      }
    : null;
  const navItems = [
    ...sectionNavItems,
    ...(calculatorLink ? [calculatorLink] : []),
  ];
  const menuLinks = Array.isArray(heroContent.mobileMenuLinks)
    ? heroContent.mobileMenuLinks
        .map((item) => asRecord(item))
        .filter((item) => asText(item.text) && asText(item.href))
        .map((item) => {
          const href = asText(item.href);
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
  if (calculatorLink) menuLinks.push(calculatorLink);
  const menuOpenLabel = asText(heroContent.menuOpenLabel);
  const menuCloseLabel = asText(heroContent.menuCloseLabel);
  const menuLabel =
    asText(heroContent.menuLabel) || data.settings?.siteName || data.page.title;
  const cta = asRecord(heroContent.primaryCta);
  const heroSectionId = hero?.id;
  const mobileCtaText = asText(heroContent.mobileCtaText) || asText(cta.text);
  const skipIntroLabel = asText(heroContent.skipIntroLabel);
  const brandName =
    data.settings?.siteName.split("|")[0]?.trim() ?? data.page.title;
  const whatsappNumber = data.settings?.whatsappNumber.replace(/\D/g, "");
  const ctaHref = asText(cta.href);
  const whatsappHref = (message: string) =>
    whatsappNumber
      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
      : ctaHref;
  const instagramUrl = data.settings?.instagramUrl;
  const instagramHandle = instagramUrl
    ? instagramUrl.match(/instagram\.com\/([^/?#]+)/i)?.[1]
    : undefined;

  return (
    <header className="relative z-30 mx-auto flex max-w-[1304px] items-center justify-between gap-5 px-5 py-4 sm:px-8 sm:py-5">
      <div className="relative flex shrink-0 items-center gap-3">
        <Link
          href={homePath}
          aria-label={data.settings?.siteName ?? data.page.title}
          className="flex items-center gap-3 text-paper no-underline"
        >
          <Image
            id="home-brand-mark"
            src="/brand/bytex-icon.svg"
            alt=""
            width={40}
            height={40}
          />
          <BrandWordmark name={brandName} className="text-2xl" />
        </Link>
        <LogoIntro skipLabel={skipIntroLabel} />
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
        <LocaleSwitch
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
        <MobileMenu
          brandNode={<BrandWordmark name={brandName} className="text-xl" />}
          locale={data.locale}
          slug={data.page.slug}
          menuLinks={menuLinks}
          menuLabel={menuLabel}
          menuOpenLabel={menuOpenLabel}
          menuCloseLabel={menuCloseLabel}
          mobileCtaText={whatsappNumber ? mobileCtaText : ""}
          mobileCtaHref={whatsappNumber ? whatsappHref(mobileCtaText) : ""}
          heroSectionId={heroSectionId}
          email={data.settings?.email}
          instagramUrl={instagramUrl}
          instagramHandle={instagramHandle}
        />
      </div>
    </header>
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
  const calculatorPage = data.navigation.find((item) => item.slug === "profit");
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
          {calculatorPage ? (
            <span className="inline-flex gap-2">
              {legalLinks.length ? <span aria-hidden="true">·</span> : null}
              <Link
                href={localizedPagePath("profit", data.locale)}
                className="text-inherit no-underline hover:text-teal"
              >
                {calculatorPage.title}
              </Link>
            </span>
          ) : null}
        </nav>
        <LocaleSwitch
          className="inline-flex min-h-9 min-w-12 items-center justify-center rounded-full border border-white/15 px-3 text-xs font-bold text-[#cfe0ea] no-underline hover:border-teal hover:text-white"
          locale={data.locale}
          slug={data.page.slug}
        />
        {data.settings?.metaPixelId &&
        /^\d{1,30}$/u.test(data.settings.metaPixelId) ? (
          <CookieSettingsButton>
            {data.locale === "en"
              ? "Cookie settings"
              : "إعدادات ملفات الارتباط"}
          </CookieSettingsButton>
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
            : <bdi dir="ltr">{data.settings.ecommerceLicenseNumber.trim()}</bdi>
          </span>
        ) : null}
      </div>
    </footer>
  );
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
