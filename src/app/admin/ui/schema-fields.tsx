"use client";

import type { ReactNode } from "react";
import { FieldHelp } from "./field-help";

type ZodDefinition = {
  type?: string;
  shape?: Record<string, unknown>;
  innerType?: unknown;
  element?: unknown;
  entries?: Record<string, string>;
  checks?: Array<{ _zod?: { def?: { check?: string; length?: number } } }>;
};

function getDefinition(schema: unknown): ZodDefinition {
  if (!schema || typeof schema !== "object") return {};
  const value = schema as {
    _zod?: { def?: ZodDefinition };
    def?: ZodDefinition;
  };
  return value._zod?.def ?? value.def ?? {};
}

function defaultForSchema(schema: unknown): unknown {
  const definition = getDefinition(schema);
  switch (definition.type) {
    case "optional":
    case "nullable":
      return undefined;
    case "string":
      return "";
    case "boolean":
      return false;
    case "enum":
      return Object.values(definition.entries ?? {})[0] ?? "";
    case "array":
      return [];
    case "object": {
      const shape = definition.shape ?? {};
      return Object.fromEntries(
        Object.entries(shape)
          .map(([key, child]) => [key, defaultForSchema(child)] as const)
          .filter(([, value]) => value !== undefined),
      );
    }
    default:
      return "";
  }
}

function updateAtPath(
  value: unknown,
  path: Array<string | number>,
  nextValue: unknown,
): unknown {
  if (path.length === 0) return nextValue;
  const [head, ...tail] = path;
  if (typeof head === "number") {
    const list = Array.isArray(value) ? [...value] : [];
    list[head] = updateAtPath(list[head], tail, nextValue);
    return list;
  }
  const object =
    value && typeof value === "object" && !Array.isArray(value)
      ? { ...(value as Record<string, unknown>) }
      : {};
  object[head] = updateAtPath(object[head], tail, nextValue);
  return object;
}

function removeAtPath(value: unknown, path: Array<string | number>): unknown {
  if (path.length === 0) return undefined;
  const [head, ...tail] = path;
  if (typeof head === "number") {
    const list = Array.isArray(value) ? [...value] : [];
    if (tail.length === 0) list.splice(head, 1);
    else list[head] = removeAtPath(list[head], tail);
    return list;
  }
  const object =
    value && typeof value === "object" && !Array.isArray(value)
      ? { ...(value as Record<string, unknown>) }
      : {};
  if (tail.length === 0) delete object[head];
  else object[head] = removeAtPath(object[head], tail);
  return object;
}

const arabicLabels: Record<string, string> = {
  headline: "العنوان الرئيسي",
  headlineParts: "كلمات العنوان",
  subline: "النص التوضيحي",
  title: "العنوان",
  description: "الوصف",
  text: "النص",
  href: "الرابط",
  primaryCta: "الزر الرئيسي",
  secondaryCta: "الزر الثانوي",
  image_url: "مسار الصورة",
  image_alt: "النص البديل للصورة",
  items: "العناصر",
  paragraphs: "الفقرات",
  stages: "المراحل",
  messages: "الرسائل",
  value: "القيمة",
  label: "التسمية",
  body: "المحتوى",
  quote: "الاقتباس",
  risk: "الخطر",
  response: "الاستجابة",
  protections: "الحمايات",
  commitments: "الالتزامات",
  steps: "الخطوات",
  features: "المزايا",
  name: "الاسم",
  icon: "الأيقونة",
  variant: "النمط",
  highlight: "تمييز",
  visible: "ظاهر للزوار",
  badgeText: "نص الشارة",
  circleBadgeText: "نص الشارة الدائرية",
  sortOrder: "الترتيب",
  primaryCtaText: "نص الزر الرئيسي",
  eyebrow: "النص التعريفي",
  maintenanceTitle: "عنوان شاشة الصيانة",
  maintenanceDescription: "وصف شاشة الصيانة",
  sampleHint: "تنبيه الأرقام المثال",
  calculator: "عنوان المدخلات",
  orders: "الطلبات المرسلة",
  price: "سعر البيع",
  priceHint: "توضيح سعر البيع",
  cost: "كلفة المنتج",
  costHint: "توضيح كلفة المنتج",
  deliveryPayer: "من يدفع التوصيل",
  customer: "الزبون",
  seller: "البائع",
  deliveryFee: "أجرة التوصيل",
  returnRate: "نسبة الراجع",
  returnFee: "أجرة توصيل الراجع",
  returnHint: "توضيح أجرة الراجع",
  adSpend: "صرف الإعلانات",
  usdRate: "سعر صرف الدولار",
  otherCosts: "مصاريف أخرى",
  results: "عنوان النتائج",
  netProfit: "الربح الصافي",
  margin: "هامش الربح",
  perOrder: "الربح لكل طلب",
  returnedOrders: "الطلبات الراجعة",
  adPerOrder: "الإعلان لكل طلب",
  returnsLoss: "خسارة الراجع",
  breakdown: "عنوان توزيع الأموال",
  revenue: "الإيراد",
  goods: "كلفة المنتجات",
  delivery: "التوصيل",
  ads: "الإعلانات",
  other: "مصاريف أخرى",
  profit: "الربح",
  loss: "الخسارة",
  leadTitle: "عنوان نموذج التواصل",
  leadIntro: "وصف نموذج التواصل",
  phone: "رقم واتساب",
  page: "اسم الصفحة أو رابطها",
  orderRange: "نطاق الطلبات",
  pain: "المشكلة الأساسية",
  consent: "نص الموافقة",
  submit: "نص زر الإرسال",
  sending: "نص حالة الإرسال",
  success: "رسالة نجاح الإرسال",
  followUp: "زر متابعة واتساب",
  whatsappMessage: "رسالة واتساب المعبأة",
  formError: "رسالة تعذر الإرسال",
  formErrorAction: "التوجيه بعد تعذر الإرسال",
  sentOrdersHint: "توضيح عدد الطلبات",
  currency: "عنوان العملة",
  currencySuffix: "لاحقة العملة",
  iqd: "اسم الدينار",
  usd: "اسم الدولار",
  select: "خيار القائمة الأول",
  deliveredOrdersLabel: "وصف الطلبات الواصلة",
  disclaimer: "التنبيه أسفل الحاسبة",
  defaults: "الأرقام الابتدائية",
  profitCalculator: "محتوى حاسبة الأرباح",
  ordersSent: "الطلبات المرسلة افتراضيًا",
  averagePriceIqd: "سعر البيع الافتراضي",
  averageCostIqd: "كلفة المنتج الافتراضية",
  deliveryPayerDefault: "من يدفع التوصيل افتراضيًا",
  deliveryFeeIqd: "أجرة التوصيل الافتراضية",
  returnRatePercent: "نسبة الراجع الافتراضية",
  returnFeeIqd: "أجرة الراجع الافتراضية",
  adCurrency: "عملة الإعلان الافتراضية",
  usdRateDefault: "سعر الصرف الافتراضي",
  otherCostsIqd: "المصاريف الافتراضية",
  ordersRangeOptions: "خيارات نطاق الطلبات",
  painOptions: "خيارات المشكلة الأساسية",
  under_100: "أقل من 100 طلب",
  "100_300": "من 100 إلى 300 طلب",
  "300_1000": "من 300 إلى 1,000 طلب",
  over_1000: "أكثر من 1,000 طلب",
  order_tracking: "تسجيل الطلبات",
  returns: "الطلبات الراجعة",
  delivery_reconciliation: "مطابقة التوصيل",
  inventory: "إدارة المخزون",
  profit_visibility: "معرفة الربح",
};

function labelFor(key: string) {
  return (
    arabicLabels[key] ??
    key
      .replace(/([A-Z])/g, " $1")
      .replaceAll("_", " ")
      .trim()
  );
}

function stringUsesTextarea(key: string) {
  return /body|description|paragraph|message|quote|headline|title/i.test(key);
}

function helpForSchemaField(path: Array<string | number>, key: string) {
  const parentPath = path.filter(
    (part): part is string => typeof part === "string",
  );
  if (key === "text" && parentPath.includes("primaryCta")) {
    return {
      ar: "يظهر على الزر الرئيسي للزوار.",
      en: "Shown on the primary button for visitors.",
    };
  }
  if (key === "text" && parentPath.includes("secondaryCta")) {
    return {
      ar: "يظهر على الزر الثانوي للزوار.",
      en: "Shown on the secondary button for visitors.",
    };
  }
  const descriptions: Record<string, { ar: string; en: string }> = {
    headline: {
      ar: "العنوان الرئيسي الظاهر في هذا القسم من الموقع.",
      en: "Main heading shown in this site section.",
    },
    headlineParts: {
      ar: "كلمات العنوان الرئيسي الظاهرة للزوار.",
      en: "Words in the main heading shown to visitors.",
    },
    subline: {
      ar: "النص الذي يظهر أسفل العنوان الرئيسي.",
      en: "Text shown below the main heading.",
    },
    title: {
      ar: "عنوان القسم الظاهر للزوار.",
      en: "Section title shown to visitors.",
    },
    description: {
      ar: "الوصف الظاهر أسفل عنوان القسم.",
      en: "Description shown below the section title.",
    },
    text: {
      ar: "النص الظاهر ضمن محتوى هذا القسم.",
      en: "Text displayed in this section's content.",
    },
    href: {
      ar: "وجهة الزر أو الرابط الذي يراه الزائر.",
      en: "Destination of the button or link visitors see.",
    },
    image_url: {
      ar: "مسار الصورة الظاهرة في هذا القسم.",
      en: "Image path displayed in this section.",
    },
    image_alt: {
      ar: "وصف الصورة لقارئات الشاشة ومحركات البحث.",
      en: "Image description for screen readers and search engines.",
    },
    items: {
      ar: "العناصر التي تظهر داخل هذا القسم.",
      en: "Items displayed inside this section.",
    },
    paragraphs: {
      ar: "الفقرات النصية الظاهرة في هذا القسم.",
      en: "Text paragraphs shown in this section.",
    },
    stages: {
      ar: "مراحل القصة التي تظهر للزوار.",
      en: "Story stages displayed to visitors.",
    },
    messages: {
      ar: "رسائل المحادثة التي تظهر للزوار.",
      en: "Conversation messages displayed to visitors.",
    },
    value: {
      ar: "القيمة أو النتيجة الظاهرة في هذا القسم.",
      en: "Value or result displayed in this section.",
    },
    label: {
      ar: "التسمية الظاهرة بجانب القيمة أو العنصر.",
      en: "Label shown beside the value or item.",
    },
    body: {
      ar: "النص التفصيلي الظاهر للزوار.",
      en: "Detailed text shown to visitors.",
    },
    quote: {
      ar: "الاقتباس الظاهر في بطاقة الشهادة.",
      en: "Quote shown in the testimonial card.",
    },
    risk: {
      ar: "نص المشكلة الظاهر في هذا القسم.",
      en: "Problem text shown in this section.",
    },
    response: {
      ar: "نص الحل الظاهر مقابل المشكلة.",
      en: "Solution text shown alongside the problem.",
    },
    protections: {
      ar: "قائمة الحمايات الظاهرة للزوار.",
      en: "Protection list shown to visitors.",
    },
    commitments: {
      ar: "الالتزامات الظاهرة ضمن هذا القسم.",
      en: "Commitments displayed in this section.",
    },
    steps: {
      ar: "الخطوات الظاهرة للزوار.",
      en: "Steps shown to visitors.",
    },
    features: {
      ar: "المزايا الظاهرة ضمن البطاقة أو القسم.",
      en: "Features shown in the card or section.",
    },
    name: {
      ar: "الاسم الظاهر لهذا العنصر على الموقع.",
      en: "Name shown for this item on the site.",
    },
    icon: {
      ar: "رمز العنصر الظاهر بجانب محتواه.",
      en: "Icon shown beside this item's content.",
    },
    variant: {
      ar: "يحدد شكل عرض هذا القسم للزوار.",
      en: "Controls how this section appears to visitors.",
    },
    highlight: {
      ar: "النص الذي يظهر مميزًا في هذا القسم.",
      en: "Text emphasized in this section.",
    },
    visible: {
      ar: "يحدد ما إذا كان هذا العنصر يظهر للزوار.",
      en: "Controls whether visitors can see this item.",
    },
    badgeText: {
      ar: "النص الظاهر داخل الشارة.",
      en: "Text shown inside the badge.",
    },
    circleBadgeText: {
      ar: "النص الظاهر حول الشارة الدائرية.",
      en: "Text shown around the circular badge.",
    },
    sortOrder: {
      ar: "يحدد ترتيب هذا العنصر على الصفحة.",
      en: "Controls this item's order on the page.",
    },
    primaryCtaText: {
      ar: "النص الظاهر على زر الإجراء الرئيسي.",
      en: "Label shown on the primary action button.",
    },
  };
  return (
    descriptions[key] ?? {
      ar: "يظهر هذا الحقل ضمن محتوى القسم عند نشر الصفحة.",
      en: "Shown in this section's content when the page is published.",
    }
  );
}

function SchemaField({
  schema,
  value,
  path,
  rootValue,
  r2Configured,
  imagePaths,
  hiddenOptionalKeys,
  onChange,
}: {
  schema: unknown;
  value: unknown;
  path: Array<string | number>;
  rootValue: unknown;
  r2Configured: boolean;
  imagePaths: string[];
  hiddenOptionalKeys: string[];
  onChange: (nextValue: unknown) => void;
}): ReactNode {
  const definition = getDefinition(schema);
  const key = String(
    [...path].reverse().find((part) => typeof part === "string") ?? "content",
  );
  const label = labelFor(key);
  const help = helpForSchemaField(path, key);
  const setValue = (nextValue: unknown) =>
    onChange(updateAtPath(rootValue, path, nextValue));

  if (definition.type === "optional" || definition.type === "nullable") {
    if (value == null && hiddenOptionalKeys.includes(key)) return null;
    if (value === undefined || value === null) {
      return (
        <div className="admin-optional-field">
          <FieldHelp ar={help.ar} en={help.en} />
          <button
            className="admin-button admin-button-secondary admin-small-button"
            onClick={() => setValue(defaultForSchema(definition.innerType))}
            type="button"
          >
            إضافة {label}
          </button>
        </div>
      );
    }
    return (
      <div className="admin-optional-field">
        <SchemaField
          schema={definition.innerType}
          value={value}
          path={path}
          rootValue={rootValue}
          r2Configured={r2Configured}
          imagePaths={imagePaths}
          hiddenOptionalKeys={hiddenOptionalKeys}
          onChange={onChange}
        />
        <button
          className="admin-link-button"
          onClick={() => onChange(removeAtPath(rootValue, path))}
          type="button"
        >
          إزالة {label}
        </button>
      </div>
    );
  }

  if (definition.type === "object") {
    const shape = definition.shape ?? {};
    return (
      <fieldset className="admin-schema-group">
        {path.length ? <legend>{label}</legend> : null}
        <div className="admin-form">
          {Object.entries(shape).map(([childKey, childSchema]) => (
            <SchemaField
              key={[...path, childKey].join(".")}
              schema={childSchema}
              value={
                value && typeof value === "object" && !Array.isArray(value)
                  ? (value as Record<string, unknown>)[childKey]
                  : undefined
              }
              path={[...path, childKey]}
              rootValue={rootValue}
              r2Configured={r2Configured}
              imagePaths={imagePaths}
              hiddenOptionalKeys={hiddenOptionalKeys}
              onChange={onChange}
            />
          ))}
        </div>
      </fieldset>
    );
  }

  if (definition.type === "array") {
    const list = Array.isArray(value) ? value : [];
    const elementSchema = definition.element;
    const requiredLength = definition.checks
      ?.map((check) => check._zod?.def)
      .find((check) => check?.check === "length_equals")?.length;
    return (
      <div className="admin-array-field">
        <div className="admin-array-heading">
          <strong>{label}</strong>
          <span className="admin-muted">{list.length} عناصر</span>
        </div>
        <FieldHelp ar={help.ar} en={help.en} />
        <div className="admin-form">
          {list.map((item, index) => (
            <div
              className="admin-array-item"
              key={`${path.join(".")}.${index}`}
            >
              <SchemaField
                schema={elementSchema}
                value={item}
                path={[...path, index]}
                rootValue={rootValue}
                r2Configured={r2Configured}
                imagePaths={imagePaths}
                hiddenOptionalKeys={hiddenOptionalKeys}
                onChange={onChange}
              />
              {requiredLength === undefined ? (
                <button
                  className="admin-link-button"
                  onClick={() =>
                    onChange(removeAtPath(rootValue, [...path, index]))
                  }
                  type="button"
                >
                  حذف العنصر
                </button>
              ) : null}
            </div>
          ))}
        </div>
        {requiredLength === undefined ? (
          <button
            className="admin-button admin-button-secondary admin-small-button"
            onClick={() => setValue([...list, defaultForSchema(elementSchema)])}
            type="button"
          >
            إضافة عنصر
          </button>
        ) : (
          <p className="admin-muted">
            يجب أن يبقى عدد العناصر {requiredLength}.
          </p>
        )}
      </div>
    );
  }

  if (definition.type === "boolean") {
    return (
      <label className="admin-checkbox">
        <input
          checked={value === true}
          onChange={(event) => setValue(event.target.checked)}
          type="checkbox"
        />
        {label}
        <FieldHelp ar={help.ar} en={help.en} />
      </label>
    );
  }

  if (definition.type === "enum") {
    const options = Object.values(definition.entries ?? {});
    return (
      <label className="admin-field">
        {label}
        <select
          value={typeof value === "string" ? value : (options[0] ?? "")}
          onChange={(event) => setValue(event.target.value)}
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <FieldHelp ar={help.ar} en={help.en} />
      </label>
    );
  }

  if (definition.type === "string") {
    const current = typeof value === "string" ? value : "";
    const imageField = /image_(url|alt)/i.test(key);
    const imageListId = `admin-image-paths-${path.join("-").replaceAll(".", "-")}`;
    return (
      <label className="admin-field">
        {label}
        {stringUsesTextarea(key) ? (
          <textarea
            dir="auto"
            rows={key.toLowerCase().includes("body") ? 7 : 3}
            value={current}
            onChange={(event) => setValue(event.target.value)}
          />
        ) : (
          <input
            dir={/href|url/i.test(key) ? "ltr" : "auto"}
            list={imageField ? imageListId : undefined}
            type="text"
            value={current}
            onChange={(event) => setValue(event.target.value)}
          />
        )}
        <FieldHelp ar={help.ar} en={help.en} />
        {imageField ? (
          <datalist id={imageListId}>
            {imagePaths.map((imagePath) => (
              <option key={imagePath} value={imagePath} />
            ))}
          </datalist>
        ) : null}
        {imageField && !r2Configured ? (
          <span className="admin-muted">
            تخزين R2 غير مهيأ. اختر مسارًا موجودًا أو أدخل مسار /brand/ يدويًا.
          </span>
        ) : null}
      </label>
    );
  }

  return null;
}

export function SchemaFields({
  schema,
  value,
  r2Configured = false,
  hiddenOptionalKeys = [],
  imagePaths = [
    "/brand/3d/hero-phone.webp",
    "/brand/3d/custom-design.webp",
    "/brand/3d/ads-growth.webp",
    "/brand/3d/security-shield.webp",
    "/brand/bytex-icon.svg",
    "/demo-perfume.svg",
    "/demo-clothing.svg",
  ],
  onChange,
}: {
  schema: unknown;
  value: Record<string, unknown>;
  r2Configured?: boolean;
  hiddenOptionalKeys?: string[];
  imagePaths?: string[];
  onChange: (nextValue: Record<string, unknown>) => void;
}) {
  return (
    <SchemaField
      schema={schema}
      value={value}
      path={[]}
      rootValue={value}
      r2Configured={r2Configured}
      imagePaths={imagePaths}
      hiddenOptionalKeys={hiddenOptionalKeys}
      onChange={(nextValue) =>
        onChange(
          nextValue &&
            typeof nextValue === "object" &&
            !Array.isArray(nextValue)
            ? (nextValue as Record<string, unknown>)
            : {},
        )
      }
    />
  );
}

export function createDefaultSectionContent(schema: unknown) {
  const value = defaultForSchema(schema);
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
