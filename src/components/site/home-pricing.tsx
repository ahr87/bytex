import type { SiteData } from "./types";
import { asText, formatIqd } from "./types";
import styles from "./home-pricing.module.css";

export function Pricing({
  content,
  data,
}: {
  content: Record<string, unknown>;
  data: SiteData;
}) {
  const monthlyLabel =
    asText(content.monthlyToggleLabel) || asText(content.monthlyLabel);
  const annualLabel =
    asText(content.annualToggleLabel) || asText(content.annualLabel);
  const monthlyPeriod = asText(content.monthlyPeriodLabel);
  const annualPeriod = asText(content.annualPeriodLabel);
  const planCtaLabel = asText(content.planCtaLabel);
  const whatsappNumber = data.settings?.whatsappNumber.replace(/\D/g, "");
  const monthlyId = `${data.locale}-billing-monthly`;
  const annualId = `${data.locale}-billing-annual`;
  return (
    <section className="px-5 py-20 sm:px-8 sm:py-28">
      <div
        className={`${styles.pricingBox} mx-auto flex max-w-[1080px] flex-col items-center gap-8`}
      >
        <SectionHeading title={asText(content.title)} align="center" />
        <div
          className="glass-surface flex rounded-full p-1.5"
          role="radiogroup"
          aria-label={asText(content.title)}
        >
          <input
            className={styles.pricingRadio}
            type="radio"
            id={monthlyId}
            name={`${data.locale}-billing-period`}
            defaultChecked
          />
          <label className={styles.toggleLabel} htmlFor={monthlyId}>
            {monthlyLabel}
          </label>
          <input
            className={`${styles.pricingRadio} ${styles.annualOption}`}
            type="radio"
            id={annualId}
            name={`${data.locale}-billing-period`}
          />
          <label className={styles.toggleLabel} htmlFor={annualId}>
            {annualLabel}
          </label>
        </div>
        <div className="grid w-full gap-5 lg:grid-cols-2">
          {data.plans.map((plan) => (
            <article
              key={plan.id}
              className={`relative isolate flex flex-col gap-5 overflow-hidden rounded-[30px] p-6 sm:p-9 ${plan.highlighted ? "border-0 text-white" : "glass-surface border border-white/10"}`}
              style={
                plan.highlighted ? undefined : { backgroundColor: "#0e1a25" }
              }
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
                  <span className={styles.monthly}>
                    {formatIqd(plan.monthlyPriceIqd)}
                  </span>
                  <span className={styles.annual}>
                    {formatIqd(plan.annualPriceIqd)}
                  </span>
                </span>
                <span className="text-sm text-[#a9bfce]">
                  {data.locale === "en" ? " / " : "/ "}
                  <span className={styles.monthly}>{monthlyPeriod}</span>
                  <span className={styles.annual}>{annualPeriod}</span>
                </span>
              </div>
              <p className="m-0 text-sm text-[#7f98aa]">
                + {asText(content.setupLabel)}{" "}
                <bdi dir="ltr" className="font-semibold text-[#cfe0ea]">
                  {formatIqd(plan.setupPriceIqd)}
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

function SectionHeading({
  title,
  align = "start",
}: {
  title: string;
  align?: "start" | "center";
}) {
  const alignment = align === "center" ? "mx-auto text-center" : "";
  return (
    <div className={`max-w-3xl ${alignment}`}>
      <h2
        className={`m-0 text-[clamp(2rem,4.7vw,3.75rem)] font-bold leading-[1.22] tracking-[-.035em] text-[#e8f1f7] ${align === "center" ? "text-center" : ""}`}
      >
        {title}
      </h2>
    </div>
  );
}
