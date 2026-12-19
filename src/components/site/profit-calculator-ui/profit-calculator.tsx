"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import type {
  AdCurrency,
  DeliveryPayer,
  ProfitCalculation,
  ProfitCalculatorInput,
} from "@/lib/profit-calculator";
import type { ProfitCalculatorContent } from "@/lib/content/section-schemas";
import { calculateProfit } from "@/lib/profit-calculator";
import { readMetaAttributionCookies } from "@/lib/analytics/meta-cookies";
import styles from "./profit-calculator.module.css";

type Locale = "ar" | "en";

export type ProfitCalculatorProps = {
  locale: Locale;
  whatsappNumber: string;
  copy: ProfitCalculatorContent;
  onResultsFirstCalculated?: () => void;
  onLeadCreated?: (eventId: string) => void;
};

type Fields = {
  ordersSent: string;
  averagePriceIqd: string;
  averageCostIqd: string;
  deliveryFeeIqd: string;
  returnRatePercent: number;
  returnFeeIqd: string;
  adSpend: string;
  usdRate: string;
  otherCostsIqd: string;
};

type LeadFields = {
  name: string;
  phone: string;
  page: string;
  ordersRange: string;
  mainPain: string;
  website: string;
};

const parseAmount = (value: string) => {
  const parsed = Number(value.replace(/,/gu, ""));
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
};

const formatWhileTyping = (value: string) => {
  const raw = value.replace(/[^\d.]/gu, "");
  if (!raw) return "";
  const [whole, ...fractionParts] = raw.split(".");
  const fraction = fractionParts.join("").slice(0, 2);
  const normalizedWhole = whole.replace(/^0+(?=\d)/u, "");
  const formattedWhole = normalizedWhole.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
  return fractionParts.length ? `${formattedWhole}.${fraction}` : formattedWhole;
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    Math.round(Math.abs(value)),
  );

function getInitialFields(copy: ProfitCalculatorContent): Fields {
  return {
    ordersSent: formatNumber(copy.defaults.ordersSent),
    averagePriceIqd: formatNumber(copy.defaults.averagePriceIqd),
    averageCostIqd: formatNumber(copy.defaults.averageCostIqd),
    deliveryFeeIqd: formatNumber(copy.defaults.deliveryFeeIqd),
    returnRatePercent: copy.defaults.returnRatePercent,
    returnFeeIqd: formatNumber(copy.defaults.returnFeeIqd),
    adSpend: formatNumber(copy.defaults.adSpend),
    usdRate: formatNumber(copy.defaults.usdRate),
    otherCostsIqd: formatNumber(copy.defaults.otherCostsIqd),
  };
}

function AmountInput({
  id,
  label,
  value,
  onChange,
  hint,
  suffix,
  min = 0,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  suffix?: string;
  min?: number;
}) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.inputWrap} dir="ltr">
        <input
          id={id}
          className={styles.input}
          type="text"
          inputMode={id === "orders-sent" ? "numeric" : "decimal"}
          autoComplete="off"
          value={value}
          onChange={(event) => {
            const formatted =
              id === "orders-sent"
                ? event.target.value
                    .replace(/\D/gu, "")
                    .replace(/\B(?=(\d{3})+(?!\d))/gu, ",")
                : formatWhileTyping(event.target.value);
            const numeric = parseAmount(formatted);
            if (
              (!formatted && min === 0) ||
              (formatted && Number.isFinite(numeric) && numeric >= min)
            ) {
              onChange(formatted);
            }
          }}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        {suffix ? <span className={styles.inputSuffix}>{suffix}</span> : null}
      </div>
      {hint ? (
        <span id={`${id}-hint`} className={styles.hint}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}

export default function ProfitCalculator({
  locale,
  whatsappNumber,
  copy,
  onResultsFirstCalculated,
  onLeadCreated,
}: ProfitCalculatorProps) {
  const english = locale === "en";
  const text = copy;
  const [fields, setFields] = useState<Fields>(() => getInitialFields(copy));
  const [deliveryPayer, setDeliveryPayer] = useState<DeliveryPayer>(
    copy.defaults.deliveryPayer,
  );
  const [adCurrency, setAdCurrency] = useState<AdCurrency>(
    copy.defaults.adCurrency,
  );
  const [returnFeeEdited, setReturnFeeEdited] = useState(false);
  const [lead, setLead] = useState<LeadFields>({
    name: "",
    phone: "",
    page: "",
    ordersRange: "",
    mainPain: "",
    website: "",
  });
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState(false);
  const [firstCalculated, setFirstCalculated] = useState(true);
  const [formStartedAt] = useState(() => Date.now());
  const sentFirstCalculated = useRef(false);
  const input: ProfitCalculatorInput = useMemo(
    () => ({
      ordersSent: Math.round(parseAmount(fields.ordersSent)),
      averagePriceIqd: parseAmount(fields.averagePriceIqd),
      averageCostIqd: parseAmount(fields.averageCostIqd),
      deliveryPayer,
      deliveryFeeIqd: parseAmount(fields.deliveryFeeIqd),
      returnRatePercent: fields.returnRatePercent,
      returnFeeIqd: parseAmount(fields.returnFeeIqd),
      adSpend: parseAmount(fields.adSpend),
      adCurrency,
      usdRate: parseAmount(fields.usdRate),
      otherCostsIqd: parseAmount(fields.otherCostsIqd),
    }),
    [adCurrency, deliveryPayer, fields],
  );
  const calculation: ProfitCalculation = useMemo(
    () => calculateProfit(input),
    [input],
  );

  useEffect(() => {
    if (!firstCalculated || sentFirstCalculated.current) return;
    sentFirstCalculated.current = true;
    onResultsFirstCalculated?.();
  }, [firstCalculated, onResultsFirstCalculated]);

  const setAmount = (key: keyof Fields, value: string) => {
    setFields((current) => ({
      ...current,
      [key]: value,
      ...(key === "deliveryFeeIqd" && !returnFeeEdited
        ? { returnFeeIqd: value }
        : {}),
    }));
    setFirstCalculated(true);
  };

  const money = (value: number) =>
    `${formatNumber(value)} ${copy.currencySuffix}`;
  const signedMoney = (value: number) =>
    `${value < 0 ? "−" : ""}${money(value)}`;
  const breakdown = [
    { label: text.revenue, value: calculation.revenueIqd, kind: "revenue" },
    { label: text.goods, value: calculation.costOfGoodsIqd, kind: "cost" },
    { label: text.delivery, value: calculation.deliveryCostIqd, kind: "cost" },
    { label: text.returnsLoss, value: calculation.returnLossIqd, kind: "loss" },
    { label: text.ads, value: calculation.adSpendIqd, kind: "cost" },
    { label: text.other, value: calculation.otherCostsIqd, kind: "cost" },
    {
      label: calculation.netProfitIqd < 0 ? text.loss : text.profit,
      value: Math.abs(calculation.netProfitIqd),
      kind: calculation.netProfitIqd < 0 ? "loss" : "profit",
    },
  ];
  const maxBar = Math.max(
    calculation.revenueIqd,
    calculation.totalCostsIqd,
    1,
  );
  const whatsappHref = `https://wa.me/${whatsappNumber.replace(/\D/gu, "")}?text=${encodeURIComponent(
    copy.whatsappMessage,
  )}`;

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    setSubmitting(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const metaCookies = readMetaAttributionCookies(document.cookie);
      const response = await fetch("/api/seller-leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: lead.name.trim(),
          phone: lead.phone.trim(),
          page: lead.page.trim(),
          ordersRange: lead.ordersRange,
          mainPain: lead.mainPain,
          calculatorSnapshot: input,
          utmSource: params.get("utm_source"),
          utmCampaign: params.get("utm_campaign"),
          utmContent: params.get("utm_content"),
          ...metaCookies,
          consent: true,
          website: lead.website,
          formStartedAt,
          locale,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; eventId?: string; error?: string; message?: string }
        | null;
      if (!response.ok || !data?.ok || !data.eventId) {
        throw new Error(text.formError);
      }
      setSuccess(true);
      onLeadCreated?.(data.eventId);
    } catch {
      setSubmitError(`${text.formError} ${text.formErrorAction}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className={styles.root}
      dir={english ? "ltr" : "rtl"}
      lang={locale}
      data-analytics-calculator=""
    >
      <div className={styles.shell}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>
            {text.eyebrow}
          </span>
          <h1>{text.title}</h1>
          <p>{text.subtitle}</p>
          <p className={styles.sampleHint}>{text.sampleHint}</p>
        </header>

        <div className={styles.mainGrid}>
          <section className={styles.panel} aria-labelledby="calculator-heading">
            <div className={styles.sectionTitle}>
              <span className={styles.sectionIndex}>01</span>
              <h2 id="calculator-heading">{text.calculator}</h2>
            </div>
            <div className={styles.inputGrid}>
              <AmountInput
                id="orders-sent"
                label={text.orders}
                value={fields.ordersSent}
                onChange={(value) => setAmount("ordersSent", value)}
                hint={text.sentOrdersHint}
              />
              <AmountInput
                id="average-price"
                label={text.price}
                value={fields.averagePriceIqd}
                onChange={(value) => setAmount("averagePriceIqd", value)}
                hint={text.priceHint}
                suffix={text.currencySuffix}
              />
              <AmountInput
                id="average-cost"
                label={text.cost}
                value={fields.averageCostIqd}
                onChange={(value) => setAmount("averageCostIqd", value)}
                hint={text.costHint}
                suffix={text.currencySuffix}
              />
              <fieldset className={styles.fieldset}>
                <legend className={styles.label}>{text.deliveryPayer}</legend>
                <div className={styles.segment} role="radiogroup" aria-label={text.deliveryPayer}>
                  {(["customer", "seller"] as const).map((payer) => (
                    <button
                      key={payer}
                      type="button"
                      role="radio"
                      aria-checked={deliveryPayer === payer}
                      className={deliveryPayer === payer ? styles.segmentActive : ""}
                      onClick={() => {
                        setDeliveryPayer(payer);
                        setFirstCalculated(true);
                      }}
                    >
                      {payer === "customer" ? text.customer : text.seller}
                    </button>
                  ))}
                </div>
              </fieldset>
              <AmountInput
                id="delivery-fee"
                label={text.deliveryFee}
                value={fields.deliveryFeeIqd}
                onChange={(value) => setAmount("deliveryFeeIqd", value)}
                suffix={text.currencySuffix}
              />
              <div className={styles.field}>
                <label className={styles.label} htmlFor="return-rate">
                  <span>{text.returnRate}</span>
                  <bdi dir="ltr" className={styles.rangeValue}>
                    {formatNumber(fields.returnRatePercent)}%
                  </bdi>
                </label>
                <input
                  id="return-rate"
                  className={styles.range}
                  type="range"
                  min="0"
                  max="50"
                  step="1"
                  value={fields.returnRatePercent}
                  onChange={(event) => {
                    setFields((current) => ({
                      ...current,
                      returnRatePercent: Number(event.target.value),
                    }));
                    setFirstCalculated(true);
                  }}
                  aria-valuetext={`${formatNumber(fields.returnRatePercent)}%`}
                />
                <div className={styles.rangeScale} dir="ltr">
                    <span>0%</span><span>50%</span>
                </div>
              </div>
              <AmountInput
                id="return-fee"
                label={text.returnFee}
                value={fields.returnFeeIqd}
                onChange={(value) => {
                  setReturnFeeEdited(true);
                  setAmount("returnFeeIqd", value);
                }}
                hint={returnFeeEdited ? undefined : text.returnHint}
                suffix={text.currencySuffix}
              />
              <div className={styles.field}>
                <label className={styles.label} htmlFor="ad-spend">{text.adSpend}</label>
                <div className={styles.moneyGroup}>
                  <div className={styles.inputWrap} dir="ltr">
                    <input
                      id="ad-spend"
                      className={styles.input}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      value={fields.adSpend}
                      onChange={(event) => setAmount("adSpend", formatWhileTyping(event.target.value))}
                    />
                    <span className={styles.inputSuffix}>{adCurrency === "USD" ? "$" : text.currencySuffix}</span>
                  </div>
                  <div className={styles.currencyToggle} role="group" aria-label={text.currency}>
                    {(["IQD", "USD"] as const).map((currency) => (
                      <button
                        key={currency}
                        type="button"
                        aria-pressed={adCurrency === currency}
                        className={adCurrency === currency ? styles.currencyActive : ""}
                        onClick={() => {
                          setAdCurrency(currency);
                          setFirstCalculated(true);
                        }}
                      >
                        {currency === "IQD" ? text.iqd : text.usd}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {adCurrency === "USD" ? (
                <AmountInput
                  id="usd-rate"
                  label={text.usdRate}
                  value={fields.usdRate}
                  onChange={(value) => setAmount("usdRate", value)}
                  suffix={text.currencySuffix}
                  min={1}
                />
              ) : null}
              <AmountInput
                id="other-costs"
                label={text.otherCosts}
                value={fields.otherCostsIqd}
                onChange={(value) => setAmount("otherCostsIqd", value)}
                suffix={text.currencySuffix}
              />
            </div>
          </section>

          <section
            className={`${styles.results} ${calculation.netProfitIqd < 0 ? styles.negative : ""}`}
            aria-labelledby="results-heading"
            aria-live="polite"
          >
            <div className={styles.sectionTitle}>
              <span className={styles.sectionIndex}>02</span>
              <h2 id="results-heading">{text.results}</h2>
            </div>
            <div className={styles.profitBlock}>
              <span className={styles.resultLabel}>{text.netProfit}</span>
              <strong className={styles.profitValue} dir="ltr">
                {signedMoney(calculation.netProfitIqd)}
              </strong>
              <span className={styles.profitNote}>
                {english
                  ? `${formatNumber(calculation.deliveredOrders)} ${text.deliveredOrdersLabel}`
                  : `${formatNumber(calculation.deliveredOrders)} ${text.deliveredOrdersLabel}`}
              </span>
            </div>
            <div className={styles.metrics}>
              <Metric
                label={text.margin}
                value={`${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(calculation.netMarginPercent)}%`}
              />
              <Metric
                label={text.returnedOrders}
                value={formatNumber(calculation.returnedOrders)}
              />
              <Metric label={text.perOrder} value={signedMoney(calculation.profitPerDeliveredOrderIqd)} />
              <Metric label={text.adPerOrder} value={money(calculation.adCostPerDeliveredOrderIqd)} />
              <Metric
                label={text.returnsLoss}
                value={money(calculation.returnLossIqd)}
                emphasis
              />
            </div>
            <div className={styles.breakdown}>
              <h3>{text.breakdown}</h3>
              {breakdown.map((item) => (
                <div className={styles.barRow} key={item.kind + item.label}>
                  <div className={styles.barMeta}>
                    <span>{item.label}</span>
                    <bdi dir="ltr">{money(item.value)}</bdi>
                  </div>
                  <div className={styles.barTrack} aria-hidden="true">
                    <span
                      className={
                        item.kind === "revenue"
                          ? styles.barRevenue
                          : item.kind === "profit"
                            ? styles.barProfit
                            : item.kind === "loss"
                              ? styles.barLoss
                              : styles.barCost
                      }
                      style={{ width: `${Math.max(item.value > 0 ? 2 : 0, Math.min(100, (item.value / maxBar) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className={styles.leadPanel} aria-labelledby="lead-heading">
          <div className={styles.leadIntro}>
            <span className={styles.sectionIndex}>03</span>
            <h2 id="lead-heading">{text.leadTitle}</h2>
            <p>{text.leadIntro}</p>
          </div>
          {success ? (
            <div className={styles.successBox} role="status">
              <p>{text.success}</p>
              <a href={whatsappHref} target="_blank" rel="noreferrer">
                {text.followUp}
              </a>
            </div>
          ) : (
            <form className={styles.form} onSubmit={submitLead}>
              <div className={styles.honeypot} aria-hidden="true">
                <label htmlFor="seller-website">Website</label>
                <input
                  id="seller-website"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={lead.website}
                  onChange={(event) => setLead({ ...lead, website: event.target.value })}
                />
              </div>
              <div className={styles.formGrid}>
                <FormInput
                  id="lead-name"
                  label={text.name}
                  value={lead.name}
                  onChange={(value) => setLead({ ...lead, name: value })}
                  required
                  autoComplete="name"
                />
                <FormInput
                  id="lead-phone"
                  label={text.phone}
                  value={lead.phone}
                  onChange={(value) => setLead({ ...lead, phone: value })}
                  required
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  autoComplete="tel"
                />
                <FormInput
                  id="lead-page"
                  label={text.page}
                  value={lead.page}
                  onChange={(value) => setLead({ ...lead, page: value })}
                  required
                />
                <FormSelect
                  id="lead-orders-range"
                  label={text.orderRange}
                  value={lead.ordersRange}
                  onChange={(value) => setLead({ ...lead, ordersRange: value })}
                  placeholder={text.select}
                   options={text.ordersRangeOptions}
                />
                <FormSelect
                  id="lead-main-pain"
                  label={text.pain}
                  value={lead.mainPain}
                  onChange={(value) => setLead({ ...lead, mainPain: value })}
                  placeholder={text.select}
                   options={text.painOptions}
                />
              </div>
              <label className={styles.consent}>
                <input
                  id="lead-contact-consent"
                  type="checkbox"
                  checked={consent}
                  required
                  onChange={(event) => setConsent(event.target.checked)}
                />
                <span>{text.consent}</span>
              </label>
              {submitError ? (
                <p className={styles.error} role="alert">{submitError}</p>
              ) : null}
              <button className={styles.submit} type="submit" disabled={submitting}>
                {submitting ? text.sending : text.submit}
                <span aria-hidden="true">{english ? "→" : "←"}</span>
              </button>
            </form>
          )}
        </section>
        <p className={styles.disclaimer}>{text.disclaimer}</p>
      </div>
    </section>
  );
}

function Metric({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className={`${styles.metric} ${emphasis ? styles.metricEmphasis : ""}`}>
      <span>{label}</span>
      <bdi dir="ltr">{value}</bdi>
    </div>
  );
}

function FormInput({
  id,
  label,
  value,
  onChange,
  required = false,
  type = "text",
  inputMode,
  dir,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: "text" | "tel";
  inputMode?: "tel";
  dir?: "ltr";
  autoComplete?: string;
}) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      <input
        className={styles.input}
        id={id}
        type={type}
        inputMode={inputMode}
        dir={dir}
        autoComplete={autoComplete}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function FormSelect({
  id,
  label,
  value,
  onChange,
  placeholder,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      <select
        className={styles.select}
        id={id}
        value={value}
        required
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}
