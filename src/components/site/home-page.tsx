"use client";

import Image from "next/image";
import Link from "next/link";
import {
  siCloudflare,
  siDocker,
  siGithub,
  siMeta,
  siNextdotjs,
  siPostgresql,
  siReact,
  siTypescript,
} from "simple-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { SiteData, SiteSection } from "./types";
import { asRecord, asRecordList, asText, asTextList, formatIqd } from "./types";
import { HomeFooter, HomeHeader } from "./home-chrome";
import { SectionView } from "./sections";

type HomeSection = SiteData["homeChrome"][number];
const anchorByType: Record<string, string> = {
  hero: "top",
  why_bytex: "why",
  process_steps: "how",
  tech_stack: "tech",
  security: "security",
  pricing: "pricing",
  faq: "faq",
  cta_band: "cta-band",
};

const stackIcons = {
  cloudflare: siCloudflare,
  nextjs: siNextdotjs,
  react: siReact,
  typescript: siTypescript,
  postgresql: siPostgresql,
  meta: siMeta,
  github: siGithub,
  docker: siDocker,
};

export function HomePage({ data }: { data: SiteData }) {
  const homeData = useMemo(
    () => ({ ...data, sections: data.homeChrome as SiteSection[] }),
    [data],
  );
  const hero = data.homeChrome.find((section) => section.type === "hero");
  const heroContent = asRecord(hero?.content);
  const skipLabel = asText(heroContent.skipIntroLabel);

  return (
    <div className="site-shell min-h-[100dvh] bg-[#07131f] text-[#e8f1f7]">
      <HomeHeader data={homeData} />
      <main
        aria-label={data.page.title}
        className="[view-transition-name:main-content]"
      >
        {data.homeChrome.map((section) => (
          <HomeSectionView key={section.id} section={section} data={homeData} />
        ))}
      </main>
      <HomeFooter data={homeData} />
      <a
        href="#why"
        className="sr-only focus:not-sr-only focus:fixed focus:end-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-teal focus:px-5 focus:py-3 focus:font-bold focus:text-[#04201d]"
      >
        {skipLabel}
      </a>
    </div>
  );
}

function HomeSectionView({
  section,
  data,
}: {
  section: HomeSection;
  data: SiteData;
}) {
  const content = asRecord(section.content);
  const id = anchorByType[section.type];
  const reveal = (node: ReactNode) =>
    section.type === "hero" ? node : <SectionReveal>{node}</SectionReveal>;
  let body: ReactNode;
  switch (section.type) {
    case "hero":
      body = <Hero content={content} locale={data.locale} />;
      break;
    case "benefits_marquee":
      body = <Benefits content={content} locale={data.locale} />;
      break;
    case "why_bytex":
      body = <Why content={content} />;
      break;
    case "process_steps":
      body = <Process content={content} />;
      break;
    case "tech_stack":
      body = <TechStack content={content} />;
      break;
    case "security":
      body = <Security content={content} />;
      break;
    case "pricing":
      body = <Pricing content={content} data={data} />;
      break;
    case "faq":
      body = <Faq content={content} data={data} />;
      break;
    case "cta_band":
      body = <CtaBand content={content} data={data} />;
      break;
    default:
      body = <SectionView section={section} data={data} />;
  }
  if (!body) return null;
  return (
    <div
      id={id}
      className="scroll-mt-6"
      data-analytics-section-id={section.id}
    >
      {reveal(body)}
    </div>
  );
}

function SectionReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (
      !element ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void import("motion").then(({ animate }) => {
          if (!element.isConnected) return;
          void animate(
            element,
            { opacity: [0, 1], y: [18, 0] },
            { duration: 0.62, ease: [0.2, 0.7, 0.2, 1] },
          );
        });
      },
      { threshold: 0.08 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="content-deferred">
      {children}
    </div>
  );
}

function Hero({
  content,
  locale,
}: {
  content: Record<string, unknown>;
  locale: SiteData["locale"];
}) {
  const heroRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const headlineParts = asRecordList(content.headlineParts);
  const highlights = asTextList(content.highlights);
  const primary = asRecord(content.primaryCta);
  const secondary = asRecord(content.secondaryCta);
  const imageUrl = asText(content.image_url);
  const imageAlt = asText(content.image_alt);
  const words = headlineParts.length
    ? headlineParts
    : [{ text: asText(content.headline), highlight: false }];
  let wordSequence = 0;
  const headlineGroups = words.map((part) => ({
    highlight: Boolean(part.highlight),
    words: asText(part.text)
      .trim()
      .split(/\s+/u)
      .filter(Boolean)
      .map((text) => ({ text, index: wordSequence++ })),
  }));
  const totalWords = wordSequence;
  useEffect(() => {
    const heading = headingRef.current;
    if (
      !heading ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const frame = window.requestAnimationFrame(() =>
      heading.classList.add("hero-words-enter"),
    );
    return () => window.cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    const element = heroRef.current;
    if (
      !element ||
      window.matchMedia("(hover: none), (max-width: 900px)").matches
    )
      return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = element.getBoundingClientRect();
        element.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
        element.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
      });
    };
    element.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      element.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <section
      ref={heroRef}
      className="hero-spotlight relative isolate overflow-hidden px-5 pb-20 pt-8 sm:px-8 sm:pb-24 lg:pb-28 lg:pt-10"
    >
      <div
        aria-hidden="true"
        className="hero-glow glow-drift pointer-events-none absolute -end-36 -top-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(25,179,166,.38),transparent_65%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute -bottom-52 -start-40 h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(circle,rgba(228,72,58,.18),transparent_66%)] blur-3xl"
      />
      <div className="hero-grid relative mx-auto grid max-w-[1240px] items-center gap-8 lg:grid-cols-[1.15fr_.85fr] lg:gap-12">
        <div className="relative z-10 flex flex-col items-start gap-6 sm:gap-7">
          {asText(content.badgeText) ? (
            <div className="glass-surface inline-flex items-center gap-3 rounded-full px-4 py-2 text-sm text-[#9fe7df]">
              <span className="h-2 w-2 rounded-full bg-teal shadow-[0_0_14px_#19b3a6]" />
              {asText(content.badgeText)}
            </div>
          ) : null}
          <h1
            ref={headingRef}
            className="max-w-4xl text-[clamp(2.7rem,7vw,5.75rem)] font-bold leading-[1.17] tracking-[-.045em]"
          >
            {headlineGroups.map((group, groupIndex) => {
              const renderedWords = group.words.map((word) => (
                <span
                  key={word.index}
                  style={{
                    animationDelay: `${120 + word.index * 70}ms`,
                    marginInlineEnd: word.index < totalWords - 1 ? "0.25em" : 0,
                  }}
                  className={`hero-word inline-block ${group.highlight ? "text-teal" : ""}`}
                >
                  {word.text}
                </span>
              ));
              return group.highlight ? (
                <span
                  key={`highlight-${groupIndex}`}
                  className="hero-highlight relative inline-block"
                >
                  {renderedWords}
                  <span
                    aria-hidden="true"
                    className="hero-underline"
                    style={{
                      transformOrigin:
                        locale === "en" ? "left center" : "right center",
                    }}
                  />
                </span>
              ) : (
                renderedWords
              );
            })}
          </h1>
          <p className="max-w-[590px] text-base leading-8 text-[#a9bfce] sm:text-lg sm:leading-9">
            {asText(content.subline)}
          </p>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto sm:gap-4">
            {asText(primary.text) && asText(primary.href) ? (
              <Link
                href={asText(primary.href)}
                data-analytics-cta=""
                className="inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-teal px-7 font-bold text-[#04201d] no-underline shadow-[0_18px_50px_-16px_rgba(25,179,166,.72)] transition-transform hover:-translate-y-1"
              >
                {asText(primary.text)} <ArrowIcon locale={locale} />
              </Link>
            ) : null}
            {asText(secondary.text) && asText(secondary.href) ? (
              <Link
                href={asText(secondary.href)}
                data-analytics-cta=""
                className="glass-surface inline-flex min-h-14 items-center justify-center rounded-full px-7 font-semibold text-white no-underline transition-transform hover:-translate-y-0.5"
              >
                {asText(secondary.text)}
              </Link>
            ) : null}
          </div>
          {highlights.length ? (
            <ul className="m-0 flex flex-wrap gap-x-6 gap-y-2 p-0 text-sm text-[#7f98aa]">
              {highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="flex list-none items-center gap-2"
                >
                  <span className="text-teal">✓</span>
                  {highlight}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative mx-auto flex min-h-[330px] w-full max-w-[580px] items-center justify-center sm:min-h-[440px] lg:min-h-[580px]">
          {asText(content.circleBadgeText) ? (
            <CircleBadge text={asText(content.circleBadgeText)} />
          ) : null}
          <div
            aria-hidden="true"
            className="absolute inset-[12%] rounded-full bg-[radial-gradient(circle,rgba(25,179,166,.3),transparent_65%)] blur-xl"
          />
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={imageAlt}
              width={900}
              height={900}
              fetchPriority="high"
              loading="eager"
              unoptimized
              sizes="(max-width: 768px) 90vw, (max-width: 1440px) 44vw, 640px"
              className="float-soft relative z-[1] h-auto w-[min(106%,640px)] drop-shadow-[0_40px_60px_rgba(0,0,0,.4)]"
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}

function CircleBadge({ text }: { text: string }) {
  const repeated = text.repeat(2);
  return (
    <div
      aria-hidden="true"
      className="badge-spin hero-badge absolute end-[1%] top-[3%] z-[2] flex h-28 w-28 items-center justify-center rounded-full bg-coral shadow-[0_16px_45px_rgba(228,72,58,.25)] sm:h-36 sm:w-36"
    >
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
        <defs>
          <path
            id="bytex-badge-circle"
            d="M100,100 m-76,0 a76,76 0 1,1 152,0 a76,76 0 1,1 -152,0"
          />
        </defs>
        <text
          fill="white"
          style={{ fontFamily: "var(--font-wordmark)" }}
          fontSize="13"
          fontWeight="700"
          letterSpacing="0.8"
          direction="ltr"
        >
          <textPath
            href="#bytex-badge-circle"
            startOffset="50%"
            textAnchor="middle"
          >
            {repeated}
          </textPath>
        </text>
      </svg>
      <Image
        src="/brand/bytex-icon.svg"
        alt=""
        width={30}
        height={30}
        className="relative h-8 w-8 rounded-lg"
      />
    </div>
  );
}

function Benefits({
  content,
  locale,
}: {
  content: Record<string, unknown>;
  locale: SiteData["locale"];
}) {
  const items = asTextList(content.items);
  if (!items.length) return null;
  return (
    <div className="-rotate-[1.2deg] overflow-hidden bg-teal py-4 text-[#04201d]">
      <div
        className="marquee-track flex w-max gap-10 whitespace-nowrap font-bold sm:gap-12 sm:text-lg"
        style={{
          animationDirection: locale === "en" ? "reverse" : "normal",
        }}
        aria-label={items.join(" · ")}
      >
        {[...items, ...items, ...items, ...items].map((item, index) => (
          <span
            key={`${item}-${index}`}
            className="flex items-center gap-10 sm:gap-12"
          >
            {item}
            <span aria-hidden="true" className="text-[#087d79]">
              ✦
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  dark = false,
  align = "start",
}: {
  eyebrow?: string;
  title: string;
  dark?: boolean;
  align?: "start" | "center";
}) {
  const alignment = align === "center" ? "mx-auto text-center" : "";
  return (
    <div className={`max-w-3xl ${alignment}`}>
      {eyebrow ? (
        <p
          dir="ltr"
          className={`mb-3 font-brand text-xs font-bold tracking-[.3em] ${dark ? "text-[#0a7c86]" : "text-teal"} ${align === "center" ? "text-center" : ""}`}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={`m-0 text-[clamp(2rem,4.7vw,3.75rem)] font-bold leading-[1.22] tracking-[-.035em] ${dark ? "text-[#10233a]" : "text-[#e8f1f7]"} ${align === "center" ? "text-center" : ""}`}
      >
        {title}
      </h2>
    </div>
  );
}

function Why({ content }: { content: Record<string, unknown> }) {
  const items = asRecordList(content.items);
  return (
    <section className="bg-[#f4f8fb] px-5 py-20 text-[#10233a] sm:px-8 sm:py-28">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10 sm:gap-12">
        <SectionHeading
          eyebrow={asText(content.eyebrow)}
          title={asText(content.title)}
          dark
        />
        <div className="why-grid grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:auto-rows-[240px]">
          {items.map((item, index) => (
            <WhyCard
              key={`${asText(item.title)}-${index}`}
              item={item}
              index={index}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function WhyCard({
  item,
  index,
}: {
  item: Record<string, unknown>;
  index: number;
}) {
  const variant = asText(item.variant);
  const imageUrl = asText(item.image_url);
  const title = asText(item.title);
  const description = asText(item.description);
  const showcase = variant === "showcase";
  const dark = showcase;
  return (
    <article
      className={`tilt-card group relative flex min-h-[230px] flex-col justify-between overflow-hidden rounded-[26px] border p-4 transition-transform duration-300 hover:-translate-y-1.5 sm:min-h-[255px] sm:p-7 ${showcase ? "col-span-2 row-span-2 min-h-[390px] border-[#10233a] bg-[#10233a] text-white" : variant === "security" ? "border-[#c9ebe6] bg-[#e7f6f4]" : "border-[#e1e9ef] bg-white"}`}
    >
      {showcase ? (
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -end-20 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(25,179,166,.4),transparent_68%)]"
        />
      ) : null}
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={asText(item.image_alt)}
          width={900}
          height={900}
          sizes={
            showcase
              ? "(max-width: 768px) 90vw, (max-width: 1440px) 42vw, 440px"
              : "180px"
          }
          className={`relative object-contain ${showcase ? "mx-auto my-auto h-[200px] w-full max-w-[440px] sm:h-[340px]" : "h-20 w-20 sm:h-28 sm:w-28"}`}
        />
      ) : (
        <FeatureMark variant={variant} index={index} />
      )}
      <div className="relative">
        <h3
          className={`${showcase ? "text-2xl sm:text-[1.85rem]" : "text-xl"} m-0 font-bold leading-tight ${dark ? "text-white" : "text-[#10233a]"}`}
        >
          {title}
        </h3>
        {description ? (
          <p
            className={`mb-0 mt-2 max-w-lg text-sm leading-7 ${dark ? "text-[#a9bfce]" : "text-[#4b6475]"}`}
          >
            {description}
          </p>
        ) : null}
      </div>
    </article>
  );
}

function FeatureMark({ variant, index }: { variant: string; index: number }) {
  if (variant === "speed")
    return (
      <svg width="120" height="72" viewBox="0 0 120 72" aria-hidden="true">
        <path
          d="M10 64a50 50 0 0 1 100 0"
          fill="none"
          stroke="#e1e9ef"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M10 64a50 50 0 0 1 80-40"
          fill="none"
          stroke="#19b3a6"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <line
          className="gauge-needle"
          x1="60"
          y1="64"
          x2="60"
          y2="22"
          stroke="#10233a"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    );
  if (variant === "security")
    return (
      <svg
        aria-hidden="true"
        width="58"
        height="58"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#0a7c86"
        strokeWidth="1.6"
      >
        <path d="m12 3 8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" />
        <path d="m8.5 12 2.5 2.5 4.5-5" />
      </svg>
    );
  return (
    <span
      aria-hidden="true"
      className={`flex h-14 w-14 items-center justify-center rounded-2xl ${index % 2 ? "bg-teal/15 text-teal-deep" : "bg-[#10233a] text-teal"}`}
    >
      <svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </svg>
    </span>
  );
}

function Process({ content }: { content: Record<string, unknown> }) {
  const steps = asRecordList(content.steps);
  return (
    <section className="px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1240px]">
        <SectionHeading title={asText(content.title)} />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
          {steps.map((step, index) => (
            <article
              key={`${asText(step.title)}-${index}`}
              className="glass-surface group flex min-h-[250px] flex-col gap-4 rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1.5 sm:p-7"
            >
              <span
                dir="ltr"
                className="font-brand text-5xl font-bold tracking-tight text-transparent [-webkit-text-stroke:1.5px_#19b3a6]"
              >
                0{index + 1}
              </span>
              <h3 className="m-0 text-xl font-bold">{asText(step.title)}</h3>
              <p className="m-0 text-sm leading-7 text-[#a9bfce]">
                {asText(step.description)}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function TechStack({ content }: { content: Record<string, unknown> }) {
  const items = asRecordList(content.items);
  const lines = asTextList(content.terminalLines);
  const terminalRef = useRef<HTMLDivElement>(null);
  const [terminalEntered, setTerminalEntered] = useState(false);
  useEffect(() => {
    const terminal = terminalRef.current;
    if (!terminal) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setTerminalEntered(true);
        observer.disconnect();
      },
      { threshold: 0.25 },
    );
    observer.observe(terminal);
    return () => observer.disconnect();
  }, []);
  return (
    <section className="px-5 pb-20 pt-10 sm:px-8 sm:pb-28">
      <div className="mx-auto grid max-w-[1240px] items-center gap-10 lg:grid-cols-2 lg:gap-12">
        <div className="space-y-6">
          <TechStackHeading
            eyebrow={asText(content.eyebrow)}
            title={asText(content.title)}
          />
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            {items.map((item, index) => {
              const icon =
                stackIcons[asText(item.icon) as keyof typeof stackIcons];
              return (
                <div
                  key={`${asText(item.icon)}-${index}`}
                  className="stack-icon glass-surface flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border-dashed p-2 text-center transition-transform duration-300 hover:-translate-y-1 sm:rounded-[22px]"
                  style={
                    icon
                      ? ({ "--brand-color": `#${icon.hex}` } as CSSProperties)
                      : undefined
                  }
                >
                  {icon ? (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="h-8 w-8 fill-current sm:h-10 sm:w-10"
                    >
                      <path d={icon.path} />
                    </svg>
                  ) : null}
                  <span className="sr-only">{asText(item.label)}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div
          ref={terminalRef}
          className="overflow-hidden rounded-3xl border border-white/10 bg-[#030b13] shadow-[0_40px_100px_-30px_rgba(25,179,166,.3)]"
          dir="ltr"
        >
          <div className="flex items-center gap-2 border-b border-white/[.08] px-4 py-3">
            <i className="h-3 w-3 rounded-full bg-coral" />
            <i className="h-3 w-3 rounded-full bg-[#f2b84b]" />
            <i className="h-3 w-3 rounded-full bg-teal" />
            <span className="ms-auto truncate font-mono text-xs text-[#5c778a]">
              {asText(content.terminalTitle)}
            </span>
          </div>
          <div className="space-y-1 px-5 py-5 font-mono text-[12px] leading-7 text-[#9fb6c6] sm:px-7 sm:py-6 sm:text-sm">
            {lines.map((line, index) => (
              <p
                key={`${line}-${index}`}
                className={`terminal-line m-0 ${terminalEntered ? "terminal-enter" : ""} ${index === lines.length - 1 ? "text-white" : ""}`}
                style={{ animationDelay: `${index * 110}ms` }}
              >
                <span className="me-2 text-teal">
                  {index === 0 ? "$" : index === lines.length - 1 ? "●" : "✓"}
                </span>
                {line}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function TechStackHeading({
  eyebrow,
  title,
}: {
  eyebrow: string;
  title: string;
}) {
  const separator = Math.max(title.indexOf("،"), title.indexOf(","));
  const firstLine = separator < 0 ? title : title.slice(0, separator + 1);
  const secondLine = separator < 0 ? "" : title.slice(separator + 1).trim();
  return (
    <div className="max-w-3xl">
      {eyebrow ? (
        <p
          dir="ltr"
          className="mb-3 font-brand text-xs font-bold tracking-[.3em] text-teal"
        >
          {eyebrow}
        </p>
      ) : null}
      <h2 className="m-0 text-[clamp(2rem,4.7vw,3.75rem)] font-bold leading-[1.22] tracking-[-.035em]">
        {firstLine}
        {secondLine ? (
          <>
            <br />
            <span className="tech-title-outline">{secondLine}</span>
          </>
        ) : null}
      </h2>
    </div>
  );
}

function Security({ content }: { content: Record<string, unknown> }) {
  const protections = asRecordList(content.protections);
  const commitments = asTextList(content.commitments);
  const imageUrl = asText(content.image_url);
  return (
    <section className="bg-[#f4f8fb] px-5 py-20 text-[#10233a] sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-[1240px] items-center gap-9 lg:grid-cols-[.85fr_1.15fr] lg:gap-14">
        <div className="relative mx-auto aspect-square w-full max-w-[440px]">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-dashed border-[#b9d7e0] [animation:badge-spin_40s_linear_infinite]"
          />
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={asText(content.image_alt)}
              width={900}
              height={900}
              sizes="(max-width: 768px) 90vw, (max-width: 1440px) 38vw, 440px"
              className="float-soft absolute inset-[8%] h-[84%] w-[84%] object-contain"
            />
          ) : null}
        </div>
        <div>
          <SectionHeading
            eyebrow={asText(content.eyebrow)}
            title={asText(content.title)}
            dark
          />
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {protections.map((item, index) => (
              <article
                key={`${asText(item.risk)}-${index}`}
                className="rounded-2xl border border-[#e1e9ef] bg-white p-4 sm:p-5"
              >
                <h3 className="m-0 text-base font-bold">{asText(item.risk)}</h3>
                <p className="mb-0 mt-1.5 text-sm leading-6 text-[#4b6475]">
                  {asText(item.response)}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {commitments.map((item) => (
              <span
                key={item}
                className="rounded-full bg-[#10233a] px-4 py-2 text-xs font-medium text-white sm:text-sm"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Pricing({
  content,
  data,
}: {
  content: Record<string, unknown>;
  data: SiteData;
}) {
  const [annual, setAnnual] = useState(false);
  const monthlyLabel =
    asText(content.monthlyToggleLabel) || asText(content.monthlyLabel);
  const annualLabel =
    asText(content.annualToggleLabel) || asText(content.annualLabel);
  const monthlyPeriod = asText(content.monthlyPeriodLabel);
  const annualPeriod = asText(content.annualPeriodLabel);
  const planCtaLabel = asText(content.planCtaLabel);
  const whatsappNumber = data.settings?.whatsappNumber.replace(/\D/g, "");
  return (
    <section className="px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto flex max-w-[1080px] flex-col items-center gap-8">
        <SectionHeading title={asText(content.title)} align="center" />
        <div
          className="glass-surface flex rounded-full p-1.5"
          role="group"
          aria-label={asText(content.title)}
        >
          <button
            type="button"
            onClick={() => setAnnual(false)}
            aria-pressed={!annual}
            className={`rounded-full px-5 py-2.5 text-sm font-semibold sm:px-6 ${!annual ? "bg-teal text-[#04201d]" : "text-[#cfe0ea]"}`}
          >
            {monthlyLabel}
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            aria-pressed={annual}
            className={`rounded-full px-5 py-2.5 text-sm font-semibold sm:px-6 ${annual ? "bg-teal text-[#04201d]" : "text-[#cfe0ea]"}`}
          >
            {annualLabel}
          </button>
        </div>
        <div className="grid w-full gap-5 lg:grid-cols-2">
          {data.plans.map((plan) => (
            <article
              key={plan.id}
              className={`relative isolate flex flex-col gap-5 overflow-hidden rounded-[30px] p-6 sm:p-9 ${plan.highlighted ? "border-0 text-white" : "glass-surface border border-white/10"}`}
            >
              {plan.highlighted ? (
                <>
                  <div
                    aria-hidden="true"
                    className="pricing-orbit absolute -inset-1/2 -z-10 bg-[conic-gradient(from_0deg,#19b3a6,transparent_30%,#e4483a_50%,transparent_70%,#19b3a6)]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-[2px] -z-10 rounded-[28px] bg-[#0d2033]"
                  />
                </>
              ) : null}
              <div className="flex items-start justify-between gap-3">
                <h3 className="m-0 text-2xl font-bold">{plan.name}</h3>
                {plan.badge ? (
                  <span className="rounded-full bg-teal px-3 py-1 text-xs font-bold text-[#04201d]">
                    {plan.badge}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span
                  className={`font-brand text-4xl font-bold tabular-nums sm:text-[3.35rem] ${plan.highlighted ? "text-[#5fe0d4]" : "text-white"}`}
                  dir="ltr"
                >
                  <PriceValue
                    value={annual ? plan.annualPriceIqd : plan.monthlyPriceIqd}
                    locale={data.locale}
                  />
                </span>
                <span className="text-sm text-[#a9bfce]">
                  {data.locale === "en" ? " / " : "/ "}
                  {annual ? annualPeriod : monthlyPeriod}
                </span>
              </div>
              <p className="m-0 text-sm text-[#7f98aa]">
                + {asText(content.setupLabel)}{" "}
                <bdi dir="ltr" className="font-semibold text-[#cfe0ea]">
                  {formatIqd(plan.setupPriceIqd, data.locale)}
                </bdi>
              </p>
              <div className="h-px bg-white/10" />
              <p className="m-0 text-sm font-semibold text-[#7f98aa]">
                {asText(content.featuresLabel)}
              </p>
              <ul className="m-0 grid gap-3 p-0 sm:grid-cols-2">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex list-none gap-3 text-sm leading-6 text-[#cfe0ea]"
                  >
                    <span className="text-teal">✓</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              {planCtaLabel ? (
                <a
                  href={
                    whatsappNumber
                      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`${planCtaLabel}: ${plan.name}`)}`
                      : "#cta-band"
                  }
                  target={whatsappNumber ? "_blank" : undefined}
                  rel={whatsappNumber ? "noreferrer" : undefined}
                  className={`mt-auto inline-flex min-h-12 items-center justify-center rounded-2xl font-bold no-underline ${plan.highlighted ? "bg-teal text-[#04201d]" : "glass-surface text-white"}`}
                >
                  {planCtaLabel}
                </a>
              ) : null}
            </article>
          ))}
        </div>
        {asText(content.foundingNote) ? (
          <p className="m-0 text-center text-sm text-[#7f98aa]">
            {asText(content.foundingNote)}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function PriceValue({
  value,
  locale,
}: {
  value: number;
  locale: SiteData["locale"];
}) {
  const [currentValue, setCurrentValue] = useState(value);
  const previousValue = useRef(value);

  useEffect(() => {
    const startValue = previousValue.current;
    previousValue.current = value;
    if (startValue === value) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const frame = window.requestAnimationFrame(() => setCurrentValue(value));
      return () => window.cancelAnimationFrame(frame);
    }

    let startTime = 0;
    let frame = 0;
    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const progress = Math.min((now - startTime) / 520, 1);
      const eased = 1 - (1 - progress) ** 3;
      setCurrentValue(Math.round(startValue + (value - startValue) * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return formatIqd(currentValue, locale);
}

function Faq({
  content,
  data,
}: {
  content: Record<string, unknown>;
  data: SiteData;
}) {
  const [openId, setOpenId] = useState<number | null>(data.faqs[0]?.id ?? null);
  return (
    <section className="px-5 pb-20 sm:px-8 sm:pb-28">
      <div className="mx-auto max-w-[900px]">
        <SectionHeading title={asText(content.title)} />
        <div className="mt-8 space-y-3">
          {data.faqs.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div
                key={faq.id}
                className="glass-surface overflow-hidden rounded-[20px]"
              >
                <h3 className="m-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-${faq.id}`}
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    className="flex min-h-[72px] w-full items-center justify-between gap-4 bg-transparent px-5 py-4 text-start text-base font-semibold text-white sm:px-6 sm:text-lg"
                  >
                    <span>{faq.question}</span>
                    <span
                      aria-hidden="true"
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl ${isOpen ? "bg-teal text-[#04201d]" : "bg-white/10 text-teal"}`}
                    >
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                </h3>
                <div
                  id={`faq-${faq.id}`}
                  className="faq-panel"
                  data-open={isOpen}
                >
                  <div>
                    <p className="m-0 px-5 pb-5 text-sm leading-7 text-[#a9bfce] sm:px-6 sm:pb-6 sm:text-base">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CtaBand({
  content,
  data,
}: {
  content: Record<string, unknown>;
  data: SiteData;
}) {
  const cta = asRecord(content.cta);
  const whatsappNumber = data.settings?.whatsappNumber.replace(/\D/g, "");
  const ctaLabel = asText(cta.text);
  const href = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(ctaLabel)}`
    : asText(cta.href) || "#top";
  return (
    <section className="px-5 pb-10 sm:px-8 sm:pb-14">
      <div className="relative mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-7 overflow-hidden rounded-[30px] bg-teal px-6 py-10 text-[#04201d] sm:rounded-[36px] sm:px-12 sm:py-16 lg:flex-row lg:items-center">
        <div
          aria-hidden="true"
          className="absolute -start-12 -top-16 h-64 w-64 rotate-[18deg] rounded-[52px] border-[24px] border-white/15"
        />
        <div className="relative max-w-[680px]">
          <h2 className="m-0 text-[clamp(2rem,4.5vw,3.5rem)] font-bold leading-[1.2]">
            {asText(content.title)}
          </h2>
          {asText(content.description) ? (
            <p className="mb-0 mt-3 max-w-2xl leading-7 text-[#063d39]/80">
              {asText(content.description)}
            </p>
          ) : null}
        </div>
        {ctaLabel ? (
          <a
            href={href}
            target={whatsappNumber ? "_blank" : undefined}
            rel={whatsappNumber ? "noreferrer" : undefined}
            className="relative inline-flex min-h-14 w-full shrink-0 items-center justify-center rounded-full bg-[#04201d] px-7 font-bold text-white no-underline transition-transform hover:-translate-y-1 sm:w-auto"
          >
            {ctaLabel}
          </a>
        ) : null}
      </div>
    </section>
  );
}

function ArrowIcon({ locale }: { locale: SiteData["locale"] }) {
  return (
    <svg
      aria-hidden="true"
      className="hero-arrow"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      style={locale === "en" ? { transform: "scaleX(-1)" } : undefined}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m15 6-6 6 6 6" />
    </svg>
  );
}
