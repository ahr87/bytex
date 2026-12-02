import Link from "next/link";
import {
  asText,
  asTextList,
  formatIqd,
  type SectionContent,
  type SiteData,
} from "./types";

type QuoteFormCopy = SectionContent;
type Plan = SiteData["plans"][number];
type Addon = SiteData["addons"][number];

export function LeadQuoteForm({
  form,
  plans,
  addons,
  status,
}: {
  form: QuoteFormCopy;
  plans: Plan[];
  addons: Addon[];
  status?: "sent" | "invalid" | "error";
}) {
  const businessTypes = asTextList(form.businessTypeOptions);
  const channels = asTextList(form.channelOptions);
  const fields = [
    {
      name: asText(form.nameLabel),
      type: "text",
      autocomplete: "name",
      key: "name",
    },
    {
      name: asText(form.businessTypeLabel),
      type: "select",
      options: businessTypes,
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
      options: channels,
      key: "currentChannel",
    },
    {
      name: asText(form.desiredDateLabel),
      type: "date",
      key: "desiredDate",
    },
  ].filter((field) => field.name);

  return (
    <form
      action="/api/leads"
      className="rounded-[1.75rem] bg-paper p-6 sm:p-9"
      method="post"
    >
      <h3 className="text-2xl font-bold text-ink">{asText(form.title)}</h3>
      {status ? (
        <div
          aria-live="polite"
          className={`mt-5 rounded-xl px-4 py-3 text-sm leading-7 ${
            status === "sent" ? "bg-teal/15 text-ink" : "bg-coral/10 text-ink"
          }`}
          role={status === "sent" ? "status" : "alert"}
        >
          {status === "sent" ? (
            <>
              <p className="font-semibold">{asText(form.successTitle)}</p>
              <p>{asText(form.successMessage)}</p>
            </>
          ) : (
            asText(
              status === "invalid" ? form.invalidMessage : form.errorMessage,
            )
          )}
        </div>
      ) : null}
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
              <input
                autoComplete={field.autocomplete}
                className="min-h-12 w-full rounded-xl border border-ink/15 bg-paper px-3 text-ink"
                dir={field.type === "text" ? "rtl" : "ltr"}
                id={`quote-${field.key}`}
                inputMode={field.type === "number" ? "numeric" : undefined}
                min={field.type === "number" ? 0 : undefined}
                name={field.key}
                required={field.key !== "desiredDate"}
                type={field.type}
              />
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
            {plans.map((plan: Plan) => (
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
            {addons.map((addon: Addon) => (
              <label
                className="flex min-h-11 items-center justify-between gap-4 border-b border-ink/10 pb-3 text-sm text-ink/80"
                key={addon.id}
              >
                <span className="flex items-center gap-3">
                  <input
                    className="h-4 w-4 accent-teal-deep"
                    name="addons"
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
              href="/privacy"
            >
              {asText(form.privacyLinkText)}
            </Link>
          ) : null}
        </span>
      </label>

      <label
        aria-hidden="true"
        className="absolute -left-[9999px]"
        tabIndex={-1}
      >
        Website
        <input autoComplete="off" name="website" tabIndex={-1} type="text" />
      </label>

      <button
        className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-6 font-semibold text-paper"
        type="submit"
      >
        {asText(form.submitLabel)}
      </button>
    </form>
  );
}
