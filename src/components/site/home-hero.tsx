import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { asRecord, asRecordList, asText, asTextList } from "./types";
import type { SiteData } from "./types";
import { HeroSpotlightPointer } from "./hero-spotlight-pointer";

export function Hero({
  content,
  locale,
}: {
  content: Record<string, unknown>;
  locale: SiteData["locale"];
}) {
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
  const headlineGroups = words
    .map((part) => ({
      highlight: Boolean(part.highlight),
      words: asText(part.text)
        .trim()
        .split(/\s+/u)
        .filter(Boolean)
        .map((text) => ({ text, index: wordSequence++ })),
    }))
    .filter((group) => group.words.length > 0);
  return (
    <section
      id="hero-spotlight"
      className="hero-spotlight relative isolate overflow-hidden px-5 pb-20 pt-8 sm:px-8 sm:pb-24 lg:pb-28 lg:pt-10"
    >
      <HeroSpotlightPointer />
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
          <h1 className="hero-words-enter max-w-4xl text-[clamp(2.7rem,7vw,5.75rem)] font-bold leading-[1.17] tracking-[-.045em]">
            {headlineGroups.map((group, groupIndex) => {
              const renderedWords = group.words.map((word, wordIndex) => (
                <Fragment key={word.index}>
                  <span
                    style={{
                      animationDelay: `${120 + word.index * 70}ms`,
                    }}
                    className={`hero-word inline-block ${group.highlight ? "text-teal" : ""}`}
                  >
                    {word.text}
                  </span>
                  {wordIndex < group.words.length - 1 ? " " : null}
                </Fragment>
              ));
              const renderedGroup = group.highlight ? (
                <span className="hero-highlight relative inline-block">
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
              return (
                <Fragment key={`headline-group-${groupIndex}`}>
                  {renderedGroup}
                  {groupIndex < headlineGroups.length - 1 ? " " : null}
                </Fragment>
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
              sizes="(max-width: 640px) min(580px, calc(100vw - 40px)), (max-width: 1023px) min(580px, calc(100vw - 64px)), (max-width: 1440px) 45vw, 540px"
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
