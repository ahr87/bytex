"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import type { SiteLocale } from "@/lib/site-locale";
import {
  asText,
  asTextList,
  formatIqd,
  type SectionContent,
  type SiteData,
} from "./types";
import { dispatchPublicAnalyticsEvent } from "./public-analytics";
import { readMetaAttributionCookies } from "@/lib/analytics/meta-cookies";

type Field = {
  name: string;
  type: "text" | "tel" | "number" | "date" | "select";
  key: string;
  autocomplete?: string;
  options?: string[];
};

export function LeadQuoteForm({
  form,
  plans,
  addons,
  locale,
  whatsappNumber,
}: {
  form: SectionContent;
  plans: SiteData["plans"];
  addons: SiteData["addons"];
  locale: SiteLocale;
  whatsappNumber: string;
}) {
  const [status, setStatus] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");
  const [whatsappSummary, setWhatsappSummary] = useState("");
  const formStartedAt = useRef(0);

  const label = (key: string) => asText(form[key]);
  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("sending");
    setWhatsappSummary("");
    const formData = new FormData(event.currentTarget);
    const rawPhone = String(formData.get("phone") ?? "").trim();
    const phoneDigits = rawPhone
      .replace(/[٠-٩۰-۹]/g, (digit) => {
        const code = digit.charCodeAt(0);
        return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
      })
      .replace(/[\s()-]/g, "");
    const name = String(formData.get("name") ?? "").trim();
    const businessType = String(formData.get("businessType") ?? "").trim();
    const productsCountText = String(
      formData.get("productsCount") ?? "",
    ).trim();
    const productsCount = Number(productsCountText);
    const currentChannel = String(formData.get("currentChannel") ?? "").trim();
    const planSlug = String(formData.get("planSlug") ?? "").trim();
    const desiredDate = String(formData.get("desiredDate") ?? "").trim();
    const consent = formData.get("consent") === "on";

    if (
      name.length < 2 ||
      !businessType ||
      !/^(?:(?:\+?964)|0)?7[0-9]{9}$/u.test(phoneDigits) ||
      !productsCountText ||
      !Number.isInteger(productsCount) ||
      productsCount < 0 ||
      !currentChannel ||
      !plans.some((plan) => plan.slug === planSlug) ||
      !consent
    ) {
      setStatus("error");
      return;
    }

    const selectedAddons = addons
      .filter((addon) => formData.get(`addon-${addon.id}`) === "on")
      .map((addon) => ({ id: addon.id, quantity: 1 }));

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          name,
          businessType,
          phone: rawPhone,
          productsCount,
          currentChannel,
          desiredDate: desiredDate || undefined,
          planSlug,
          consent,
          addons: selectedAddons,
          website: String(formData.get("website") ?? ""),
          formStartedAt: formStartedAt.current || Date.now(),
          utmSource: new URLSearchParams(window.location.search).get(
            "utm_source",
          ),
          utmMedium: new URLSearchParams(window.location.search).get(
            "utm_medium",
          ),
          utmCampaign: new URLSearchParams(window.location.search).get(
            "utm_campaign",
          ),
          ...readMetaAttributionCookies(document.cookie),
        }),
      });
      const result: {
        ok?: boolean;
        code?: string;
        eventId?: string;
      } = await response.json();
      if (!response.ok || !result.ok) {
        setStatus("error");
        return;
      }
      if (result.eventId) {
        dispatchPublicAnalyticsEvent({
          eventName: "quote_submitted",
          eventId: result.eventId,
        });
      }

      const plan = plans.find((item) => item.slug === planSlug);
      const selectedAddonNames = addons
        .filter((addon) => selectedAddons.some((item) => item.id === addon.id))
        .map((addon) => addon.name);
      const lines = [
        label("whatsappSummaryTitle"),
        `${label("whatsappNameLabel")}: ${name}`,
        `${label("whatsappBusinessLabel")}: ${businessType}`,
        `${label("whatsappPhoneLabel")}: ${rawPhone}`,
        `${label("whatsappProductsLabel")}: ${productsCount}`,
        `${label("whatsappChannelLabel")}: ${currentChannel}`,
        `${label("whatsappPlanLabel")}: ${plan?.name ?? planSlug}`,
        `${label("whatsappAddonsLabel")}: ${selectedAddonNames.join(", ") || "—"}`,
        ...(desiredDate
          ? [`${label("whatsappDateLabel")}: ${desiredDate}`]
          : []),
      ].filter((line) => !line.startsWith(": "));
      setWhatsappSummary(
        whatsappNumber
          ? `https://wa.me/${whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(lines.join("\n"))}`
          : "",
      );
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };
  const fields = (
    [
      {
        name: asText(form.nameLabel),
        type: "text",
        autocomplete: "name",
        key: "name",
      },
      {
        name: asText(form.businessTypeLabel),
        type: "select",
        options: asTextList(form.businessTypeOptions),
        key: "businessType",
      },
      {
        name: asText(form.phoneLabel),
        type: "tel",
        autocomplete: "tel",
        key: "phone",
      },
      {
        name: asText(form.productsCountLabel),
        type: "number",
        key: "productsCount",
      },
      {
        name: asText(form.channelLabel),
        type: "select",
        options: asTextList(form.channelOptions),
        key: "currentChannel",
      },
      {
        name: asText(form.desiredDateLabel),
        type: "date",
        key: "desiredDate",
      },
    ] satisfies Field[]
  ).filter((field) => field.name);

  return (
    <form
      className="rounded-[1.75rem] bg-paper p-6 sm:p-9"
      onSubmit={submitForm}
      onFocusCapture={(event) => {
        const target = event.target;
        if (
          target instanceof HTMLElement &&
          target.getAttribute("name") !== "website" &&
          !formStartedAt.current
        ) {
          formStartedAt.current = Date.now();
        }
      }}
      onChangeCapture={() => {
        if (!formStartedAt.current) formStartedAt.current = Date.now();
      }}
      noValidate
      data-analytics-calculator=""
    >
      <div aria-hidden="true" className="absolute -start-[10000px] h-px w-px">
        <label htmlFor="quote-website">Website</label>
        <input
          autoComplete="off"
          id="quote-website"
          name="website"
          tabIndex={-1}
          type="text"
        />
      </div>
      <h3 className="text-2xl font-bold text-ink">{asText(form.title)}</h3>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <label
            className="space-y-2 text-sm font-medium text-ink/75"
            htmlFor={`quote-${field.key}`}
            key={field.key}
          >
            <span>{field.name}</span>
            {field.type === "select" ? (
              <select
                className="min-h-12 w-full rounded-xl border border-ink/15 bg-paper px-3 text-ink"
                defaultValue=""
                id={`quote-${field.key}`}
                name={field.key}
                required
              >
                <option disabled value="">
                  {field.name}
                </option>
                {field.options?.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : (
              <>
                <input
                  autoComplete={field.autocomplete}
                  className="min-h-12 w-full rounded-xl border border-ink/15 bg-paper px-3 text-ink"
                  dir={field.type === "text" && locale === "ar" ? "rtl" : "ltr"}
                  id={`quote-${field.key}`}
                  inputMode={field.type === "number" ? "numeric" : undefined}
                  min={field.type === "number" ? 0 : undefined}
                  name={field.key}
                  required={field.key !== "desiredDate"}
                  type={field.type}
                />
                {field.key === "phone" && asText(form.phoneHelp) ? (
                  <span className="block text-xs text-ink/55">
                    {asText(form.phoneHelp)}
                  </span>
                ) : null}
              </>
            )}
          </label>
        ))}
      </div>

      {plans.length ? (
        <fieldset className="mt-6 border-t border-ink/10 pt-5">
          <legend className="mb-3 font-semibold text-ink">
            {asText(form.planLabel)}
          </legend>
          {asText(form.estimateLabel) ? (
            <p className="mb-3 text-sm text-ink/60">
              {asText(form.estimateLabel)}
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            {plans.map((plan) => (
              <label
                className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-ink/15 px-4 py-3"
                key={plan.id}
              >
                <span className="flex items-center gap-3">
                  <input
                    className="h-4 w-4 accent-teal-deep"
                    name="planSlug"
                    required
                    type="radio"
                    value={plan.slug}
                  />
                  <span className="font-semibold text-ink">{plan.name}</span>
                </span>
                <bdi className="text-sm font-bold tabular-nums" dir="ltr">
                  {formatIqd(plan.setupPriceIqd)}
                </bdi>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {addons.length ? (
        <fieldset className="mt-6 border-t border-ink/10 pt-5">
          <legend className="mb-3 font-semibold text-ink">
            {asText(form.addonsLabel)}
          </legend>
          <div className="space-y-3">
            {addons.map((addon) => (
              <label
                className="flex min-h-11 items-center justify-between gap-4 border-b border-ink/10 pb-3 text-sm text-ink/80"
                key={addon.id}
              >
                <span className="flex items-center gap-3">
                  <input
                    className="h-4 w-4 accent-teal-deep"
                    name={`addon-${addon.id}`}
                    type="checkbox"
                    value={addon.id}
                  />
                  <span>
                    {addon.name}
                    {addon.unit ? ` · ${addon.unit}` : ""}
                  </span>
                </span>
                <bdi className="shrink-0 font-semibold tabular-nums" dir="ltr">
                  {formatIqd(addon.priceIqd)}
                </bdi>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <label className="mt-5 flex min-h-11 items-start gap-3 text-sm leading-6 text-ink/70">
        <input
          className="mt-1 h-4 w-4 accent-teal-deep"
          name="consent"
          required
          type="checkbox"
        />
        <span>
          {asText(form.consentLabel)}{" "}
          {asText(form.privacyLinkText) ? (
            <Link
              className="font-semibold text-teal-deep underline underline-offset-4"
              href={`/${locale === "en" ? "en/" : ""}privacy`}
            >
              {asText(form.privacyLinkText)}
            </Link>
          ) : null}
        </span>
      </label>

      {status === "error" ? (
        <p className="mt-4 text-sm font-medium text-red-700" role="alert">
          {label("invalidMessage") || label("errorMessage")}
        </p>
      ) : null}
      {status === "success" ? (
        <div className="mt-4 space-y-2" role="status">
          <p className="font-semibold text-ink">{label("successTitle")}</p>
          <p className="text-sm text-ink/70">{label("successMessage")}</p>
          {whatsappSummary && label("whatsappOpenLabel") ? (
            <a
              className="inline-flex min-h-11 items-center rounded-full bg-teal-deep px-5 font-semibold text-white no-underline"
              href={whatsappSummary}
              rel="noreferrer"
              target="_blank"
            >
              {label("whatsappOpenLabel")}
            </a>
          ) : null}
        </div>
      ) : null}
      <button
        className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-6 font-semibold text-paper disabled:cursor-not-allowed disabled:opacity-80"
        disabled={status === "sending"}
        type="submit"
      >
        {status === "sending"
          ? label("submittingLabel") || label("submitLabel")
          : label("submitLabel")}
      </button>
    </form>
  );
}
