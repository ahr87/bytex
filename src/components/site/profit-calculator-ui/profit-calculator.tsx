"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import type {
  AdCurrency,
  DeliveryPayer,
  ProfitCalculation,
  ProfitCalculatorInput,
} from "@/lib/profit-calculator";
import { calculateProfit } from "@/lib/profit-calculator";
import styles from "./profit-calculator.module.css";

type Locale = "ar" | "en";

export type ProfitCalculatorProps = {
  locale: Locale;
  whatsappNumber: string;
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

const defaultFields: Fields = {
  ordersSent: "200",
  averagePriceIqd: "35,000",
  averageCostIqd: "18,000",
  deliveryFeeIqd: "5,000",
  returnRatePercent: 15,
  returnFeeIqd: "5,000",
  adSpend: "300",
  usdRate: "1,450",
  otherCostsIqd: "200,000",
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
  onResultsFirstCalculated,
  onLeadCreated,
}: ProfitCalculatorProps) {
  const english = locale === "en";
  const [fields, setFields] = useState<Fields>(defaultFields);
  const [deliveryPayer, setDeliveryPayer] = useState<DeliveryPayer>("customer");
  const [adCurrency, setAdCurrency] = useState<AdCurrency>("USD");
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

  const text = {
    title: english ? "You sell a lot… but do you know what you really earn?" : "تبيع هواية… بس تعرف شكد تربح فعلاً؟",
    subtitle: english
      ? "Calculate your net profit after delivery, returns, and ads — in a minute, for free."
      : "احسب ربحك الصافي بعد التوصيل والراجع والإعلانات — بدقيقة وببلاش.",
    sampleHint: english
      ? "Example figures are prefilled. Replace them with your monthly numbers."
      : "الأرقام المعروضة مثال؛ بدّلها بأرقامك الشهرية.",
    calculator: english ? "Your monthly numbers" : "أرقامك بالشهر",
    orders: english ? "Orders sent per month" : "الطلبات المرسلة بالشهر",
    price: english ? "Average selling price" : "معدل سعر البيع",
    priceHint: english
      ? "Per order, excluding delivery."
      : "للطلب الواحد، بدون أجرة التوصيل.",
    cost: english ? "Average product cost" : "معدل كلفة المنتج",
    costHint: english
      ? "Include shipping to your location."
      : "تشمل الشحن لحدّك.",
    deliveryPayer: english ? "Who pays delivery?" : "منو يدفع التوصيل؟",
    customer: english ? "Customer" : "الزبون",
    seller: english ? "Seller" : "أنت",
    deliveryFee: english ? "Delivery fee" : "أجرة التوصيل",
    returnRate: english ? "Return rate" : "نسبة الراجع",
    returnFee: english ? "Return delivery fee" : "أجرة توصيل الراجع",
    returnHint: english
      ? "Follows the delivery fee unless you change it."
      : "تتبع أجرة التوصيل إلا إذا غيّرتها.",
    adSpend: english ? "Monthly ad spend" : "صرف الإعلانات بالشهر",
    usdRate: english ? "USD exchange rate (IQD)" : "سعر صرف الدولار (د.ع)",
    otherCosts: english ? "Other monthly costs" : "مصاريف شهرية ثانية",
    results: english ? "Your estimated result" : "نتيجتك التقريبية",
    netProfit: english ? "Net profit this month" : "ربحك الصافي هالشهر",
    margin: english ? "Net margin" : "هامش الربح الصافي",
    perOrder: english ? "Profit per delivered order" : "ربحك لكل طلب واصل",
    returnedOrders: english ? "Estimated returned orders" : "الطلبات الراجعة المتوقعة",
    adPerOrder: english ? "Ad cost per delivered order" : "كلفة الإعلان لكل طلب واصل",
    returnsLoss: english ? "Your return loss this month" : "خسارتك من الراجع هالشهر",
    breakdown: english ? "Where the money goes" : "وين تروح الفلوس",
    revenue: english ? "Revenue" : "الإيراد",
    goods: english ? "Product cost" : "كلفة المنتجات",
    delivery: english ? "Delivery paid by seller" : "التوصيل على البائع",
    ads: english ? "Ads" : "الإعلانات",
    other: english ? "Other costs" : "مصاريف ثانية",
    profit: english ? "Net profit" : "الربح الصافي",
    loss: english ? "Net loss" : "صافي الخسارة",
    leadTitle: english
      ? "Want these numbers automatically every day?"
      : "تريد تعرف هالأرقام كل يوم تلقائياً؟",
    leadIntro: english
      ? "Join the first 10 founding sellers and get the launch discount."
      : "سجّل بأول 10 بائعين مؤسسين واحصل على خصم الإطلاق.",
    name: english ? "Your name" : "اسمك",
    phone: english ? "WhatsApp number" : "رقم واتساب",
    page: english ? "Page name or link" : "اسم الصفحة أو رابطها",
    orderRange: english ? "Orders per month" : "طلباتك بالشهر",
    pain: english ? "What takes the most effort?" : "شنو أكثر شي متعبك؟",
    consent: english
      ? "Contact me on WhatsApp about the system only."
      : "نتواصل وياك على واتساب بخصوص النظام فقط.",
    submit: english ? "Request a quick follow-up" : "اطلب تواصل سريع",
    sending: english ? "Sending…" : "دا نرسل طلبك…",
    success: english
      ? "We got your request. We’ll contact you within two hours during business hours."
      : "وصلنا طلبك. راح نتواصل وياك خلال ساعتين بأوقات الدوام.",
    followUp: english ? "Continue on WhatsApp" : "تابعنا على واتساب",
    formError: english
      ? "We couldn’t send your request. Check your connection and try again."
      : "ما قدرنا نرسل طلبك. تأكد من الاتصال وحاول مرة ثانية.",
    formErrorAction: english
      ? "Your details are still here. Try again, or contact us on WhatsApp."
      : "معلوماتك بعدها موجودة. حاول مرة ثانية أو راسلنا على واتساب.",
    sentOrdersHint: english ? "Whole orders" : "عدد الطلبات",
    currency: english ? "Currency" : "العملة",
    iqd: english ? "IQD" : "د.ع",
    usd: english ? "USD" : "دولار",
    select: english ? "Choose one" : "اختار",
  };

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

  const money = (value: number) => `${formatNumber(value)} د.ع`;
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
    english ? "I sent a BYTEX calculator request." : "قدمت طلب تواصل من حاسبة BYTEX.",
  )}`;

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    if (!consent) {
      setSubmitError(
        english
          ? "Please agree to WhatsApp contact to continue."
          : "وافق على التواصل عبر واتساب حتى نكمل.",
      );
      return;
    }
    setSubmitting(true);
    try {
      const params = new URLSearchParams(window.location.search);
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
        const serverMessage = data?.message || data?.error;
        throw new Error(
          serverMessage ||
            (response.status >= 500
              ? english
                ? "The service is temporarily unavailable."
                : "الخدمة متوقفة مؤقتاً."
              : text.formError),
        );
      }
      setSuccess(true);
      onLeadCreated?.(data.eventId);
    } catch (error) {
      const detail =
        error instanceof Error && error.message ? error.message : text.formError;
      setSubmitError(`${detail} ${text.formErrorAction}`);
    } finally {
      setSubmitting(false);
    }
  }

  const painOptions = english
    ? [
        ["order_tracking", "Recording orders"],
        ["returns", "Returns"],
        ["delivery_reconciliation", "Matching delivery payments"],
        ["inventory", "Inventory"],
        ["profit_visibility", "I don’t know my profit"],
      ]
    : [
        ["order_tracking", "تسجيل الطلبات"],
        ["returns", "الراجع"],
        ["delivery_reconciliation", "مطابقة فلوس التوصيل"],
        ["inventory", "المخزون"],
        ["profit_visibility", "ما أعرف ربحي"],
      ];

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
            {english ? "BYTEX · PROFIT CHECK" : "BYTEX · حاسبة الربح"}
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
                suffix="د.ع"
              />
              <AmountInput
                id="average-cost"
                label={text.cost}
                value={fields.averageCostIqd}
                onChange={(value) => setAmount("averageCostIqd", value)}
                hint={text.costHint}
                suffix="د.ع"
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
                suffix="د.ع"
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
                suffix="د.ع"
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
                    <span className={styles.inputSuffix}>{adCurrency === "USD" ? "$" : "د.ع"}</span>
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
                  suffix="د.ع"
                  min={1}
                />
              ) : null}
              <AmountInput
                id="other-costs"
                label={text.otherCosts}
                value={fields.otherCostsIqd}
                onChange={(value) => setAmount("otherCostsIqd", value)}
                suffix="د.ع"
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
                  ? `${formatNumber(calculation.deliveredOrders)} estimated delivered orders`
                  : `${formatNumber(calculation.deliveredOrders)} طلب متوقع يوصل`}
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
                  options={
                    english
                      ? [["under_100", "<100"], ["100_300", "100–300"], ["300_1000", "300–1,000"], ["over_1000", ">1,000"]]
                      : [["under_100", "أقل من 100"], ["100_300", "100–300"], ["300_1000", "300–1,000"], ["over_1000", "أكثر من 1,000"]]
                  }
                />
                <FormSelect
                  id="lead-main-pain"
                  label={text.pain}
                  value={lead.mainPain}
                  onChange={(value) => setLead({ ...lead, mainPain: value })}
                  placeholder={text.select}
                  options={painOptions}
                />
              </div>
              <label className={styles.consent}>
                <input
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
        <p className={styles.disclaimer}>
          {english
            ? "An estimate based on the numbers you entered. Actual results may vary."
            : "النتيجة تقديرية حسب الأرقام اللي دخلتها، والنتيجة الفعلية ممكن تختلف."}
        </p>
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
  options: string[][];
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
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
    </div>
  );
}
