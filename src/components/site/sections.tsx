import Image from "next/image";
import Link from "next/link";
import type { SiteData, SiteSection } from "./types";
import { LeadQuoteForm } from "./lead-quote-form";
import { asRecord, asRecordList, asText, asTextList, formatIqd } from "./types";

function Heading({
  eyebrow,
  title,
  description,
  inverted = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  inverted?: boolean;
}) {
  return (
    <div className="max-w-3xl space-y-4">
      {eyebrow ? (
        <p
          className={`text-xs font-semibold uppercase tracking-[0.2em] ${inverted ? "text-teal" : "text-teal-deep"}`}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={`text-3xl font-bold leading-[1.35] tracking-[-0.04em] sm:text-4xl lg:text-5xl ${inverted ? "text-paper" : "text-ink"}`}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={`max-w-2xl text-base leading-8 sm:text-lg ${inverted ? "text-paper/70" : "text-ink/65"}`}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}

function Hero({
  content,
  brand,
}: {
  content: Record<string, unknown>;
  brand: string;
}) {
  const headline = asText(content.headline);
  const subline = asText(content.subline);
  const primary = asRecord(content.primaryCta);
  const secondary = asRecord(content.secondaryCta);
  const bubbles = asTextList(content.chatBubbles);
  return (
    <section className="relative isolate overflow-hidden bg-ink text-paper">
      <div
        className="absolute inset-y-0 start-0 hidden w-[42%] border-s border-paper/10 lg:block"
        aria-hidden="true"
      />
      <div className="relative mx-auto grid min-h-[680px] max-w-site items-center gap-12 px-page py-section lg:grid-cols-[1.08fr_0.92fr]">
        <div className="relative z-[1] max-w-3xl space-y-7">
          <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-teal">
            <span className="h-px w-10 bg-teal" />
            <span dir="ltr">{brand.split("|")[0]?.trim() || brand}</span>
          </div>
          <h1 className="text-[clamp(2.5rem,7vw,6.25rem)] font-bold leading-[1.18] tracking-[-0.055em]">
            {headline}
          </h1>
          <p className="max-w-2xl text-base leading-8 text-paper/70 sm:text-lg sm:leading-9">
            {subline}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            {asText(primary.text) && asText(primary.href) ? (
              <Link
                href={asText(primary.href)}
                data-analytics-cta=""
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-teal px-6 font-semibold text-ink no-underline"
              >
                {asText(primary.text)}
              </Link>
            ) : null}
            {asText(secondary.text) && asText(secondary.href) ? (
              <Link
                href={asText(secondary.href)}
                data-analytics-cta=""
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-paper/30 px-6 font-semibold text-paper no-underline"
              >
                {asText(secondary.text)}
              </Link>
            ) : null}
          </div>
        </div>
        <div
          className="relative mx-auto flex min-h-[360px] w-full max-w-[570px] items-center justify-center lg:min-h-[500px]"
          aria-hidden="true"
        >
          <div className="absolute h-[min(82vw,420px)] w-[min(82vw,420px)] rounded-full border border-paper/15" />
          <div className="absolute h-[min(63vw,322px)] w-[min(63vw,322px)] rounded-full border border-paper/15" />
          <div className="relative flex aspect-[0.8] w-[min(68vw,310px)] flex-col overflow-hidden rounded-[2rem] border border-paper/20 bg-[#f7f9fb] p-4 text-ink shadow-[0_28px_90px_rgba(0,0,0,0.24)]">
            <div className="flex h-10 items-center justify-between border-b border-ink/10 px-1">
              <span
                className="font-brand text-xs font-bold tracking-tight"
                dir="ltr"
              >
                {brand.split("|")[0]?.trim() || brand}
              </span>
              <span className="h-2 w-12 rounded-full bg-ink/10" />
            </div>
            <div className="flex flex-1 flex-col justify-center gap-3 py-4">
              <span className="ms-auto h-3 w-[68%] rounded-full bg-ink/10" />
              <span className="ms-auto h-3 w-[42%] rounded-full bg-ink/10" />
              <div className="my-2 grid grid-cols-2 gap-2">
                <span className="aspect-square rounded-2xl bg-[#d8e9e6]" />
                <span className="aspect-square rounded-2xl bg-[#eeddd5]" />
                <span className="aspect-square rounded-2xl bg-[#dce4ee]" />
                <span className="aspect-square rounded-2xl bg-[#e8e4d7]" />
              </div>
              <span className="h-9 rounded-xl bg-teal" />
            </div>
            <div className="flex items-center justify-between border-t border-ink/10 pt-3">
              <span className="h-2 w-14 rounded-full bg-ink/10" />
              <span className="h-7 w-7 rounded-full bg-ink/10" />
            </div>
          </div>
          {bubbles.slice(0, 3).map((bubble, index) => (
            <div
              key={`${bubble}-${index}`}
              className={`absolute max-w-[72%] rounded-2xl border border-ink/5 bg-paper px-4 py-3 text-sm font-medium text-ink shadow-xl ${index === 0 ? "start-0 top-[12%]" : index === 1 ? "end-0 top-[42%]" : "start-[2%] bottom-[10%]"}`}
            >
              {bubble}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Story({ content }: { content: Record<string, unknown> }) {
  const stages = asRecordList(content.stages);
  const paragraphs = asTextList(content.paragraphs);
  return (
    <section className="bg-[#e8f1ef] px-page py-section">
      <div className="mx-auto max-w-site">
        <Heading title={asText(content.title)} />
        {paragraphs.length > 0 ? (
          <div className="mt-6 grid gap-4 text-base leading-8 text-ink/70 md:grid-cols-2">
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        ) : null}
        <div className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stages.map((stage, index) => {
            const messages = asTextList(stage.messages);
            return (
              <article
                key={`${asText(stage.title)}-${index}`}
                className="flex min-h-[300px] flex-col rounded-[1.5rem] border border-ink/10 bg-paper p-6"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-sm font-bold tracking-wider text-teal-deep"
                    dir="ltr"
                  >
                    0{index + 1}
                  </span>
                  <span className="h-2 w-2 rounded-full bg-teal" />
                </div>
                <h3 className="mt-9 text-xl font-bold leading-8 text-ink">
                  {asText(stage.title)}
                </h3>
                {messages.length ? (
                  <div className="mt-5 space-y-2">
                    {messages.map((message) => (
                      <p
                        key={message}
                        className="rounded-xl bg-[#eef2f2] px-3 py-2 text-sm leading-6 text-ink/70"
                      >
                        {message}
                      </p>
                    ))}
                  </div>
                ) : null}
                {asText(stage.storefrontLabel) ? (
                  <div className="mt-5 rounded-xl border border-ink/10 p-4">
                    <div className="mb-3 h-2 w-16 rounded-full bg-teal" />
                    <p className="text-sm text-ink/70">
                      {asText(stage.storefrontLabel)}
                    </p>
                  </div>
                ) : null}
                {asText(stage.notification) ? (
                  <p className="mt-5 rounded-xl bg-ink px-4 py-3 text-sm text-paper">
                    {asText(stage.notification)}
                  </p>
                ) : null}
                {asText(stage.sourceLabel) ? (
                  <p className="mt-5 rounded-xl bg-teal/15 px-4 py-3 text-sm font-semibold text-teal-deep">
                    {asText(stage.sourceLabel)}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Problem({ content }: { content: Record<string, unknown> }) {
  const items = asTextList(content.items);
  return (
    <section className="bg-[#f4e9e4] px-page py-section-compact">
      <div className="mx-auto grid max-w-site gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
        <Heading title={asText(content.title)} />
        <div className="grid gap-x-8 sm:grid-cols-2">
          {items.map((item, index) => (
            <div key={item} className="flex gap-4 border-t border-ink/20 py-5">
              <span className="text-sm font-bold text-coral" dir="ltr">
                0{index + 1}
              </span>
              <p className="max-w-lg text-base leading-7 text-ink/80">{item}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureSection({
  content,
  numbered = false,
}: {
  content: Record<string, unknown>;
  numbered?: boolean;
}) {
  const items = asRecordList(content.items);
  return (
    <section className="bg-paper px-page py-section">
      <div className="mx-auto max-w-site">
        <Heading title={asText(content.title)} />
        <div className="mt-12 grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <article
              key={`${asText(item.title)}-${index}`}
              className="group border-t border-ink/15 py-6 sm:py-8"
            >
              <div className="mb-7 flex items-center justify-between">
                <span className="text-sm font-bold text-teal-deep" dir="ltr">
                  {numbered ? `0${index + 1}` : "—"}
                </span>
                <span className="h-3 w-3 rounded-full border border-teal-deep" />
              </div>
              <h3 className="text-xl font-bold leading-8 text-ink">
                {asText(item.title)}
              </h3>
              {asText(item.description) ? (
                <p className="mt-3 max-w-lg leading-7 text-ink/65">
                  {asText(item.description)}
                </p>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Process({ content }: { content: Record<string, unknown> }) {
  const steps = asRecordList(content.steps);
  return (
    <section className="bg-ink px-page py-section-compact text-paper">
      <div className="mx-auto max-w-site">
        <Heading title={asText(content.title)} inverted />
        <div className="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <article
              key={`${asText(step.title)}-${index}`}
              className="border-t border-paper/25 pt-5"
            >
              <span
                className="text-4xl font-bold tracking-[-0.06em] text-teal"
                dir="ltr"
              >
                0{index + 1}
              </span>
              <h3 className="mt-5 text-lg font-semibold leading-8">
                {asText(step.title)}
              </h3>
              {asText(step.description) ? (
                <p className="mt-2 text-sm leading-7 text-paper/65">
                  {asText(step.description)}
                </p>
              ) : null}
            </article>
          ))}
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
  return (
    <section id="pricing" className="bg-paper px-page py-section">
      <div className="mx-auto max-w-site">
        <Heading
          title={asText(content.title)}
          description={asText(content.description)}
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          {data.plans.map((plan) => (
            <article
              key={plan.id}
              className={`rounded-[1.75rem] border p-6 sm:p-8 ${plan.highlighted ? "border-ink bg-ink text-paper" : "border-ink/15 bg-[#edf2f0] text-ink"}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <h3 className="text-2xl font-bold">{plan.name}</h3>
                {plan.badge ? (
                  <span
                    className={`rounded-full px-3 py-1 text-sm ${plan.highlighted ? "bg-teal text-ink" : "bg-ink text-paper"}`}
                  >
                    {plan.badge}
                  </span>
                ) : null}
              </div>
              <div className="mt-7 grid gap-4 border-y border-current/15 py-5 sm:grid-cols-3">
                <Price
                  label={asText(content.setupLabel)}
                  value={plan.setupPriceIqd}
                />
                <Price
                  label={asText(content.monthlyLabel)}
                  value={plan.monthlyPriceIqd}
                  period={data.locale === "en" ? " / month" : undefined}
                />
                <Price
                  label={asText(content.annualLabel)}
                  value={plan.annualPriceIqd}
                  period={data.locale === "en" ? " / year" : undefined}
                />
              </div>
              <p className="mt-6 text-sm font-semibold text-current/70">
                {asText(content.featuresLabel)}
              </p>
              <ul className="mt-3 grid gap-x-5 gap-y-3 sm:grid-cols-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-3 text-sm leading-6">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Price({
  label,
  value,
  period,
}: {
  label: string;
  value: number;
  period?: string;
}) {
  return (
    <div>
      <p className="text-sm text-current/60">{label}</p>
      <p className="mt-1 text-lg font-bold tabular-nums" dir="ltr">
        <bdi dir="ltr">
          {formatIqd(value)}
          {period}
        </bdi>
      </p>
    </div>
  );
}

function QuoteCalculator({
  content,
  data,
}: {
  content: Record<string, unknown>;
  data: SiteData;
}) {
  const form = asRecord(content.form);
  const hasForm = Boolean(asText(form.title));
  if (hasForm) {
    return (
      <section
        id="quote-calculator"
        className="bg-[#e8f1ef] px-page py-section"
      >
        <div className="mx-auto max-w-site">
          <div className="mb-10">
            <Heading
              title={asText(content.title)}
              description={asText(content.description)}
            />
          </div>
          <div className="max-w-4xl">
            <LeadQuoteForm
              form={form}
              plans={data.plans}
              addons={data.addons}
              locale={data.locale}
              whatsappNumber={data.settings?.whatsappNumber ?? ""}
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="quote-calculator" className="bg-[#e8f1ef] px-page py-section">
      <div className="mx-auto grid max-w-site gap-10 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <Heading
            title={asText(content.title)}
            description={asText(content.description)}
          />
          <div className="mt-8 rounded-2xl bg-ink p-6 text-paper">
            <p className="text-sm text-paper/65">
              {asText(content.addonsLabel)}
            </p>
            <ul className="mt-4 space-y-4">
              {data.addons.map((addon) => (
                <li
                  key={addon.id}
                  className="flex items-start justify-between gap-4 border-b border-paper/15 pb-3"
                >
                  <span className="leading-6">
                    {addon.name}
                    {addon.unit ? ` · ${addon.unit}` : ""}
                  </span>
                  <bdi
                    className="shrink-0 font-semibold tabular-nums"
                    dir="ltr"
                  >
                    {formatIqd(addon.priceIqd)}
                  </bdi>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="rounded-[1.75rem] border border-ink/10 bg-paper p-6 sm:p-9">
          <p className="text-sm text-ink/60">{asText(content.setupLabel)}</p>
          <div className="mt-4 space-y-4">
            {data.plans.map((plan) => (
              <div
                className="flex items-center justify-between gap-4 border-b border-ink/10 pb-4"
                key={plan.id}
              >
                <span className="font-semibold">{plan.name}</span>
                <bdi className="font-bold tabular-nums" dir="ltr">
                  {formatIqd(plan.setupPriceIqd)}
                </bdi>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm leading-7 text-ink/60">
            {asText(content.monthlyLabel)}
          </p>
        </div>
      </div>
    </section>
  );
}

function Portfolio({
  content,
  data,
}: {
  content: Record<string, unknown>;
  data: SiteData;
}) {
  const whatsappNumber = data.settings?.whatsappNumber.replace(/\D/g, "");
  const startingPrice = data.plans.length
    ? Math.min(...data.plans.map((plan) => plan.setupPriceIqd))
    : null;
  return (
    <section className="bg-paper px-page py-section">
      <div className="mx-auto max-w-site">
        <Heading
          title={asText(content.title)}
          description={asText(content.description)}
        />
        <div className="mt-12 space-y-16">
          {data.portfolio.map((item) => (
            <article
              className="grid items-center gap-6 lg:grid-cols-[1.6fr_1fr] lg:gap-12"
              key={item.id}
            >
              <DesignCover item={item} />
              <div>
                {item.isDemo && asText(content.demoLabel) ? (
                  <span className="rounded-full bg-[#e8f1ef] px-3 py-1 text-xs font-semibold text-teal-deep">
                    {asText(content.demoLabel)}
                  </span>
                ) : null}
                <h3 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">
                  {item.title}
                </h3>
                <p className="mt-1 text-ink/70">{item.category}</p>
                {startingPrice !== null && asText(content.startingLabel) ? (
                  <p className="mt-4 text-ink">
                    {asText(content.startingLabel)}{" "}
                    <bdi className="font-bold tabular-nums" dir="ltr">
                      {formatIqd(startingPrice)}
                    </bdi>
                  </p>
                ) : null}
                <div className="mt-6 flex flex-wrap gap-3">
                  {item.url ? (
                    <a
                      className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-6 font-semibold text-paper no-underline hover:bg-[#1b3757]"
                      href={item.url}
                      {...(item.url.startsWith("/")
                        ? {}
                        : { rel: "noreferrer", target: "_blank" })}
                    >
                      {asText(content.tryLabel) || item.url}
                    </a>
                  ) : null}
                  {whatsappNumber && asText(content.chooseLabel) ? (
                    <a
                      className="inline-flex min-h-12 items-center justify-center rounded-full border border-ink/40 px-6 font-semibold text-ink no-underline hover:border-ink"
                      href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`${asText(content.chooseLabel)}: ${item.title}`)}`}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {asText(content.chooseLabel)}
                    </a>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function DesignCover({ item }: { item: SiteData["portfolio"][number] }) {
  const cover = (
    <Image
      alt={item.title}
      className="object-cover object-top"
      fill
      priority
      sizes="(max-width: 1023px) 100vw, 60vw"
      src={item.coverImageUrl}
    />
  );
  const frame =
    "relative block aspect-[16/10] overflow-hidden rounded-[1.5rem] bg-[#e8f1ef]";
  // The buttons beside the cover carry the accessible link.
  return item.url?.startsWith("/") ? (
    <a href={item.url} className={frame} tabIndex={-1} aria-hidden="true">
      {cover}
    </a>
  ) : (
    <div className={frame}>{cover}</div>
  );
}

function Testimonials({
  content,
  data,
}: {
  content: Record<string, unknown>;
  data: SiteData;
}) {
  return (
    <section className="bg-[#f4e9e4] px-page py-section-compact">
      <div className="mx-auto max-w-site">
        <Heading title={asText(content.title)} />
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {data.testimonials.map((item) => (
            <figure
              key={item.id}
              className="flex min-h-[250px] flex-col justify-between rounded-[1.5rem] bg-paper p-6 sm:p-8"
            >
              <blockquote className="text-xl font-medium leading-9 text-ink">
                “{item.quote}”
              </blockquote>
              <figcaption className="mt-8 border-t border-ink/10 pt-4">
                <p className="font-bold text-ink">{item.name}</p>
                <p className="text-sm text-ink/60">{item.business}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq({
  content,
  data,
}: {
  content: Record<string, unknown>;
  data: SiteData;
}) {
  return (
    <section className="bg-paper px-page py-section">
      <div className="mx-auto grid max-w-site gap-10 lg:grid-cols-[0.75fr_1.25fr]">
        <Heading title={asText(content.title)} />
        <div className="border-t border-ink/15">
          {data.faqs.map((faq) => (
            <details key={faq.id} className="group border-b border-ink/15">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 text-lg font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <span>{faq.question}</span>
                <span
                  aria-hidden="true"
                  className="text-xl font-normal text-teal-deep"
                >
                  +
                </span>
              </summary>
              <p className="max-w-2xl pb-5 leading-8 text-ink/65">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaBand({ content }: { content: Record<string, unknown> }) {
  const cta = asRecord(content.cta);
  return (
    <section className="bg-teal px-page py-section-compact">
      <div className="mx-auto flex max-w-site flex-col gap-7 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          <h2 className="text-3xl font-bold leading-[1.35] tracking-[-0.04em] text-ink sm:text-4xl">
            {asText(content.title)}
          </h2>
          <p className="mt-3 text-base leading-8 text-ink/75">
            {asText(content.description)}
          </p>
        </div>
        {asText(cta.text) && asText(cta.href) ? (
          <Link
            className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-ink px-6 font-semibold text-paper no-underline"
            href={asText(cta.href)}
            data-analytics-cta=""
          >
            {asText(cta.text)}
          </Link>
        ) : null}
      </div>
    </section>
  );
}

function RichText({
  content,
  data,
}: {
  content: Record<string, unknown>;
  data: SiteData;
}) {
  const body = asText(content.body).replace(
    /^(?:Last updated: \d{4}-\d{2}-\d{2}\.|آخر تحديث: \d{4}-\d{2}-\d{2}\.)\s*\n+/u,
    "",
  );
  const isLegalPage =
    data.page.slug === "privacy" || data.page.slug === "terms";
  const updatedAt =
    isLegalPage && data.lastUpdatedAt
      ? new Intl.DateTimeFormat(
          data.locale === "en" ? "en-GB" : "ar-IQ-u-nu-latn",
          {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          },
        ).format(data.lastUpdatedAt)
      : null;
  return (
    <section className="bg-paper px-page py-section-compact">
      <article className="mx-auto max-w-4xl">
        <h1 className="text-4xl font-bold leading-[1.35] tracking-[-0.04em] text-ink sm:text-5xl">
          {asText(content.title)}
        </h1>
        {isLegalPage && updatedAt ? (
          <p className="mt-3 text-sm text-ink/55" dir="auto">
            {data.locale === "en" ? "Last updated: " : "آخر تحديث: "}
            {updatedAt}
          </p>
        ) : null}
        <div className="mt-8 space-y-5 text-base leading-9 text-ink/75 sm:text-lg">
          {body
            .split(/\n+/)
            .filter(Boolean)
            .map((paragraph, index) => (
              <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>
            ))}
        </div>
      </article>
    </section>
  );
}

function Stats({ content }: { content: Record<string, unknown> }) {
  return (
    <section className="bg-[#e8f1ef] px-page py-section-compact">
      <div className="mx-auto max-w-site">
        <Heading title={asText(content.title)} />
        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {asRecordList(content.items).map((item, index) => (
            <div
              key={`${asText(item.label)}-${index}`}
              className="border-t border-ink/20 pt-4"
            >
              <p
                className="text-4xl font-bold tracking-[-0.06em] text-teal-deep"
                dir="ltr"
              >
                {asText(item.value)}
              </p>
              <p className="mt-2 text-sm font-medium text-ink/70">
                {asText(item.label)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Logos({ content }: { content: Record<string, unknown> }) {
  const items = asTextList(content.items);
  return (
    <section className="overflow-hidden border-y border-ink/10 bg-paper px-page py-12">
      <div className="mx-auto max-w-site">
        <h2 className="text-sm font-semibold text-ink/60">
          {asText(content.title)}
        </h2>
        <div className="mt-6 flex flex-wrap gap-3">
          {items.map((item) => (
            <span
              key={item}
              className="rounded-full border border-ink/15 px-5 py-3 text-sm font-semibold text-ink/75"
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SectionView({
  section,
  data,
}: {
  section: SiteSection;
  data: SiteData;
}) {
  const content = asRecord(section.content);
  switch (section.type) {
    case "hero":
      return (
        <Hero
          content={content}
          brand={data.settings?.siteName ?? data.page.title}
        />
      );
    case "story_scroll":
      return <Story content={content} />;
    case "problem":
      return <Problem content={content} />;
    case "features_grid":
      return <FeatureSection content={content} />;
    case "why_bytex":
      return <FeatureSection content={content} numbered />;
    case "process_steps":
      return <Process content={content} />;
    case "pricing":
      return <Pricing content={content} data={data} />;
    case "quote_calculator":
      return <QuoteCalculator content={content} data={data} />;
    case "portfolio":
      return <Portfolio content={content} data={data} />;
    case "testimonials":
      return <Testimonials content={content} data={data} />;
    case "faq":
      return <Faq content={content} data={data} />;
    case "cta_band":
      return <CtaBand content={content} />;
    case "rich_text":
      return <RichText content={content} data={data} />;
    case "stats":
      return <Stats content={content} />;
    case "logos_marquee":
      return <Logos content={content} />;
    default:
      return null;
  }
}
