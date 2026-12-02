import type { getPage } from "@/lib/content/get-page";

type PageContent = NonNullable<Awaited<ReturnType<typeof getPage>>>;
type ContentRecord = Record<string, unknown>;

type PlainHomePageProps = {
  data: PageContent;
};

function isRecord(value: unknown): value is ContentRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function textValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function formatIqd(value: number) {
  return new Intl.NumberFormat("ar-IQ", {
    maximumFractionDigits: 0,
  }).format(value);
}

function renderValue(value: unknown, key: string): React.ReactNode {
  if (value === null || value === undefined || key === "href") {
    return null;
  }

  if (typeof value === "string") {
    if (key === "text" && value.length > 0) {
      return <span>{value}</span>;
    }

    return <p key={`${key}-${value.slice(0, 20)}`}>{value}</p>;
  }

  if (typeof value === "number") {
    return <p key={key}>{formatIqd(value)}</p>;
  }

  if (typeof value === "boolean") {
    return null;
  }

  if (Array.isArray(value)) {
    return (
      <ul key={key}>
        {value.map((item, index) => (
          <li key={`${key}-${index}`}>
            {renderValue(item, `${key}-${index}`)}
          </li>
        ))}
      </ul>
    );
  }

  if (!isRecord(value)) {
    return null;
  }

  const href = textValue(value.href);
  const text = textValue(value.text);
  if (href && text) {
    return (
      <a className="inline-block underline" href={href} key={key}>
        {text}
      </a>
    );
  }

  const title = textValue(value.title) || textValue(value.headline);
  const body = Object.entries(value)
    .filter(
      ([entryKey]) => !["title", "headline", "href", "text"].includes(entryKey),
    )
    .map(([entryKey, entryValue]) => renderValue(entryValue, entryKey));

  return (
    <div className="space-y-2" key={key}>
      {title ? <h3 className="text-lg font-semibold">{title}</h3> : null}
      {text ? <p>{text}</p> : null}
      {body}
    </div>
  );
}

function ContentBody({ content }: { content: ContentRecord }) {
  const headline = textValue(content.headline);
  const title = textValue(content.title);
  const body = Object.entries(content)
    .filter(([key]) => !["headline", "title"].includes(key))
    .map(([key, value]) => renderValue(value, key));

  return (
    <>
      {headline ? (
        <h1 className="mb-4 text-3xl font-bold">{headline}</h1>
      ) : null}
      {title ? <h2 className="mb-4 text-2xl font-bold">{title}</h2> : null}
      <div className="space-y-3">{body}</div>
    </>
  );
}

function PricingSection({
  content,
  data,
}: {
  content: ContentRecord;
  data: PageContent;
}) {
  const title = textValue(content.title);
  const description = textValue(content.description);
  const setupLabel = textValue(content.setupLabel);
  const monthlyLabel = textValue(content.monthlyLabel);
  const annualLabel = textValue(content.annualLabel);
  const currencyLabel = textValue(content.currencyLabel);
  const featuresLabel = textValue(content.featuresLabel);

  return (
    <div className="space-y-4">
      {title ? <h2 className="text-2xl font-bold">{title}</h2> : null}
      {description ? <p>{description}</p> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {data.plans.map((plan) => (
          <article
            className={`space-y-3 border p-4 ${plan.highlighted ? "border-teal-deep" : ""}`}
            key={plan.id}
          >
            <h3 className="text-xl font-semibold">{plan.name}</h3>
            {plan.badge ? <p>{plan.badge}</p> : null}
            <p>
              {setupLabel}: {formatIqd(plan.setupPriceIqd)} {currencyLabel}
            </p>
            <p>
              {monthlyLabel}: {formatIqd(plan.monthlyPriceIqd)} {currencyLabel}
            </p>
            <p>
              {annualLabel}: {formatIqd(plan.annualPriceIqd)} {currencyLabel}
            </p>
            <h4 className="font-semibold">{featuresLabel}</h4>
            <ul className="list-disc space-y-1 pe-6">
              {plan.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}

function AddonsSection({
  content,
  data,
}: {
  content: ContentRecord;
  data: PageContent;
}) {
  const title = textValue(content.title);
  const description = textValue(content.description);
  const label = textValue(content.addonsLabel);
  const currencyLabel = textValue(content.currencyLabel);

  return (
    <div className="space-y-4">
      {title ? <h2 className="text-2xl font-bold">{title}</h2> : null}
      {description ? <p>{description}</p> : null}
      {label ? <h3 className="text-lg font-semibold">{label}</h3> : null}
      <ul className="list-disc space-y-2 pe-6">
        {data.addons.map((addon) => (
          <li key={addon.id}>
            {addon.name}: {formatIqd(addon.priceIqd)} {currencyLabel}{" "}
            {addon.unit}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PortfolioSection({
  content,
  data,
}: {
  content: ContentRecord;
  data: PageContent;
}) {
  const title = textValue(content.title);
  const description = textValue(content.description);
  const demoLabel = textValue(content.demoLabel);

  return (
    <div className="space-y-4">
      {title ? <h2 className="text-2xl font-bold">{title}</h2> : null}
      {description ? <p>{description}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {data.portfolio.map((item) => (
          <article className="space-y-2" key={item.id}>
            {/* The source URL is editable database content and may point to R2. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={item.title}
              className="aspect-[4/3] w-full border object-cover"
              height={600}
              src={item.coverImageUrl}
              width={800}
            />
            <h3 className="text-lg font-semibold">{item.title}</h3>
            <p>{item.category}</p>
            {item.isDemo ? <p>{demoLabel}</p> : null}
            {item.url ? (
              <a className="underline" href={item.url} rel="noreferrer">
                {item.url}
              </a>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}

function FaqSection({
  content,
  data,
}: {
  content: ContentRecord;
  data: PageContent;
}) {
  const title = textValue(content.title);

  return (
    <div className="space-y-4">
      {title ? <h2 className="text-2xl font-bold">{title}</h2> : null}
      <div className="space-y-3">
        {data.faqs.map((faq) => (
          <details className="border-b py-3" key={faq.id}>
            <summary className="cursor-pointer font-semibold">
              {faq.question}
            </summary>
            <p className="pt-3">{faq.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

export function PlainHomePage({ data }: PlainHomePageProps) {
  return (
    <main
      aria-label={data.page.title}
      className="mx-auto w-full max-w-5xl space-y-12 px-6 py-10"
    >
      {data.sections.map((section) => (
        <section className="space-y-4" id={section.type} key={section.id}>
          {section.type === "pricing" ? (
            <PricingSection content={section.content} data={data} />
          ) : section.type === "quote_calculator" ? (
            <AddonsSection content={section.content} data={data} />
          ) : section.type === "portfolio" ? (
            <PortfolioSection content={section.content} data={data} />
          ) : section.type === "faq" ? (
            <FaqSection content={section.content} data={data} />
          ) : (
            <ContentBody content={section.content} />
          )}
        </section>
      ))}
    </main>
  );
}
