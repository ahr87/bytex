"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CollectionName } from "@/lib/admin/collections";
import { FieldHelp } from "./field-help";

type DraftMeta = {
  draftKey: string;
  operation: string;
  payload: Record<string, unknown>;
  updatedAt: string;
};

type CollectionRecord = Record<string, unknown> & {
  id: number | null;
  localKey?: string;
  _draft?: DraftMeta;
};

type FieldConfig = {
  key: string;
  label: string;
  type: "text" | "number" | "textarea" | "lines" | "boolean" | "locale";
  direction?: "ltr" | "auto";
  nullable?: boolean;
  price?: boolean;
};

const collectionLabels: Record<CollectionName, string> = {
  plans: "الباقات",
  addons: "الإضافات",
  faqs: "الأسئلة الشائعة",
  portfolio: "معرض الأعمال",
  testimonials: "آراء العملاء",
};

const fields: Record<CollectionName, FieldConfig[]> = {
  plans: [
    { key: "name", label: "اسم الباقة بالعربية", type: "text" },
    {
      key: "nameEn",
      label: "Plan name in English",
      type: "text",
      direction: "ltr",
    },
    { key: "slug", label: "رمز الباقة", type: "text", direction: "ltr" },
    {
      key: "setupPriceIqd",
      label: "رسوم الإعداد",
      type: "number",
      price: true,
    },
    {
      key: "monthlyPriceIqd",
      label: "السعر الشهري",
      type: "number",
      price: true,
    },
    {
      key: "annualPriceIqd",
      label: "السعر السنوي",
      type: "number",
      price: true,
    },
    { key: "badge", label: "شارة بالعربية", type: "text", nullable: true },
    {
      key: "badgeEn",
      label: "Badge in English",
      type: "text",
      direction: "ltr",
      nullable: true,
    },
    {
      key: "features",
      label: "المزايا بالعربية، عنصر في كل سطر",
      type: "lines",
    },
    {
      key: "featuresEn",
      label: "Features in English, one per line",
      type: "lines",
      direction: "ltr",
    },
    { key: "highlighted", label: "إبراز هذه الباقة", type: "boolean" },
    { key: "visible", label: "ظاهرة للزوار", type: "boolean" },
    { key: "sortOrder", label: "ترتيب العرض", type: "number" },
  ],
  addons: [
    { key: "name", label: "اسم الإضافة بالعربية", type: "text" },
    {
      key: "nameEn",
      label: "Add-on name in English",
      type: "text",
      direction: "ltr",
    },
    { key: "priceIqd", label: "السعر", type: "number", price: true },
    { key: "unit", label: "الوحدة بالعربية", type: "text" },
    { key: "unitEn", label: "Unit in English", type: "text", direction: "ltr" },
    { key: "visible", label: "ظاهرة للزوار", type: "boolean" },
    { key: "sortOrder", label: "ترتيب العرض", type: "number" },
  ],
  faqs: [
    { key: "locale", label: "اللغة", type: "locale" },
    { key: "question", label: "السؤال", type: "text" },
    { key: "answer", label: "الإجابة", type: "textarea" },
    { key: "visible", label: "ظاهر للزوار", type: "boolean" },
    { key: "sortOrder", label: "ترتيب العرض", type: "number" },
  ],
  portfolio: [
    { key: "locale", label: "اللغة", type: "locale" },
    { key: "title", label: "اسم المشروع", type: "text" },
    { key: "category", label: "التصنيف", type: "text" },
    {
      key: "coverImageUrl",
      label: "مسار صورة الغلاف",
      type: "text",
      direction: "ltr",
    },
    {
      key: "gallery",
      label: "مسارات المعرض، مسار في كل سطر",
      type: "lines",
      direction: "ltr",
    },
    {
      key: "url",
      label: "رابط المشروع",
      type: "text",
      direction: "ltr",
      nullable: true,
    },
    { key: "isDemo", label: "مشروع تجريبي", type: "boolean" },
    { key: "visible", label: "ظاهر للزوار", type: "boolean" },
    { key: "sortOrder", label: "ترتيب العرض", type: "number" },
  ],
  testimonials: [
    { key: "locale", label: "اللغة", type: "locale" },
    { key: "name", label: "اسم العميل", type: "text" },
    { key: "business", label: "اسم النشاط", type: "text" },
    { key: "quote", label: "نص التقييم", type: "textarea" },
    { key: "avatarUrl", label: "مسار الصورة", type: "text", direction: "ltr" },
    { key: "visible", label: "ظاهر للزوار", type: "boolean" },
    { key: "sortOrder", label: "ترتيب العرض", type: "number" },
  ],
};

const blankRecords: Record<CollectionName, Record<string, unknown>> = {
  plans: {
    name: "",
    nameEn: "",
    slug: "",
    setupPriceIqd: 0,
    monthlyPriceIqd: 0,
    annualPriceIqd: 0,
    badge: null,
    badgeEn: null,
    features: [],
    featuresEn: [],
    highlighted: false,
    visible: true,
    sortOrder: 0,
  },
  addons: {
    name: "",
    nameEn: "",
    priceIqd: 0,
    unit: "",
    unitEn: "",
    visible: true,
    sortOrder: 0,
  },
  faqs: {
    locale: "ar",
    question: "",
    answer: "",
    visible: true,
    sortOrder: 0,
  },
  portfolio: {
    locale: "ar",
    title: "",
    category: "",
    coverImageUrl: "/brand/3d/custom-design.webp",
    gallery: [],
    url: null,
    isDemo: false,
    visible: true,
    sortOrder: 0,
  },
  testimonials: {
    locale: "ar",
    name: "",
    business: "",
    quote: "",
    avatarUrl: "",
    visible: true,
    sortOrder: 0,
  },
};

function helpForCollectionField(collection: CollectionName, key: string) {
  const descriptions: Record<string, { ar: string; en: string }> = {
    name: {
      ar: "الاسم الظاهر للزوار في البطاقة أو القائمة.",
      en: "Name shown to visitors in the card or list.",
    },
    nameEn: {
      ar: "الاسم الظاهر للزوار عند عرض الموقع بالإنجليزية.",
      en: "Name shown when visitors view the English site.",
    },
    slug: {
      ar: "رمز الباقة المستخدم في الصفحة وطلبات الأسعار.",
      en: "Plan identifier used on the site and quote requests.",
    },
    setupPriceIqd: {
      ar: "رسوم الإعداد الظاهرة في بطاقة الباقة.",
      en: "Setup fee shown on the plan card.",
    },
    monthlyPriceIqd: {
      ar: "السعر الشهري الظاهر في بطاقة الباقة.",
      en: "Monthly price shown on the plan card.",
    },
    annualPriceIqd: {
      ar: "السعر السنوي الظاهر في بطاقة الباقة.",
      en: "Annual price shown on the plan card.",
    },
    priceIqd: {
      ar: "السعر الظاهر بجانب الإضافة.",
      en: "Price shown beside the add-on.",
    },
    badge: {
      ar: "شارة الباقة الظاهرة في النسخة العربية.",
      en: "Badge shown on the Arabic plan card.",
    },
    badgeEn: {
      ar: "شارة الباقة الظاهرة في النسخة الإنجليزية.",
      en: "Badge shown on the English plan card.",
    },
    features: {
      ar: "قائمة المزايا الظاهرة في بطاقة الباقة العربية.",
      en: "Features shown on the Arabic plan card.",
    },
    featuresEn: {
      ar: "قائمة المزايا الظاهرة في بطاقة الباقة الإنجليزية.",
      en: "Features shown on the English plan card.",
    },
    highlighted: {
      ar: "يبرز بطاقة هذه الباقة للزوار.",
      en: "Highlights this plan card for visitors.",
    },
    visible: {
      ar: "يحدد ما إذا كان العنصر يظهر على الموقع.",
      en: "Controls whether this item appears on the site.",
    },
    sortOrder: {
      ar: "يحدد ترتيب العنصر بين العناصر الظاهرة.",
      en: "Controls this item's order among visible items.",
    },
    unit: {
      ar: "وحدة الإضافة الظاهرة في النسخة العربية.",
      en: "Add-on unit shown on the Arabic site.",
    },
    unitEn: {
      ar: "وحدة الإضافة الظاهرة في النسخة الإنجليزية.",
      en: "Add-on unit shown on the English site.",
    },
    locale: {
      ar: "يحدد لغة هذا العنصر التي يراها الزائر.",
      en: "Selects the language visitors see for this item.",
    },
    question: {
      ar: "السؤال الظاهر في قسم الأسئلة الشائعة.",
      en: "Question shown in the FAQ section.",
    },
    answer: {
      ar: "الإجابة الظاهرة أسفل السؤال في قسم الأسئلة الشائعة.",
      en: "Answer shown below the FAQ question.",
    },
    title: {
      ar: "اسم المشروع الظاهر في بطاقة معرض الأعمال.",
      en: "Project name shown on the portfolio card.",
    },
    category: {
      ar: "تصنيف المشروع الظاهر في بطاقة معرض الأعمال.",
      en: "Project category shown on the portfolio card.",
    },
    coverImageUrl: {
      ar: "الصورة الرئيسية الظاهرة في بطاقة المشروع.",
      en: "Main image shown on the project card.",
    },
    gallery: {
      ar: "مسارات الصور الظاهرة داخل معرض المشروع.",
      en: "Image paths shown in the project gallery.",
    },
    url: {
      ar: "الرابط الذي يفتحه الزائر من بطاقة المشروع.",
      en: "Link visitors open from the project card.",
    },
    isDemo: {
      ar: "يضع علامة مشروع تجريبي على بطاقة المشروع.",
      en: "Marks the project card as a demo.",
    },
    business: {
      ar: "اسم النشاط الظاهر في بطاقة التقييم.",
      en: "Business name shown on the testimonial card.",
    },
    quote: {
      ar: "نص التقييم الظاهر في بطاقة الشهادة.",
      en: "Review text shown on the testimonial card.",
    },
    avatarUrl: {
      ar: "الصورة الظاهرة بجانب تقييم العميل.",
      en: "Image shown beside the customer testimonial.",
    },
  };
  if (key === "name" && collection === "testimonials") {
    return {
      ar: "اسم العميل الظاهر في بطاقة التقييم.",
      en: "Customer name shown on the testimonial card.",
    };
  }
  return (
    descriptions[key] ?? {
      ar: "يظهر هذا الحقل في عنصر الموقع عند نشر التغييرات.",
      en: "Shown on the site item when changes are published.",
    }
  );
}

function formatIqd(value: unknown) {
  const amount =
    typeof value === "number" && Number.isFinite(value) ? value : 0;
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(amount)} د.ع`;
}

function keyFor(record: CollectionRecord) {
  return record._draft?.draftKey ?? String(record.id ?? record.localKey ?? "");
}

function entityIdFor(record: CollectionRecord) {
  if (record.id !== null) return String(record.id);
  return record._draft?.draftKey.split(":").at(-1) ?? null;
}

function valuesFor(record: CollectionRecord) {
  return (
    record._draft?.payload ??
    Object.fromEntries(
      Object.entries(record).filter(
        ([key]) => key !== "id" && key !== "_draft",
      ),
    )
  );
}

export default function CollectionManager({
  collection,
}: {
  collection: CollectionName;
}) {
  const [records, setRecords] = useState<CollectionRecord[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, Record<string, unknown>>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const collectionFields = fields[collection];
  const hasUnsavedChanges =
    Object.keys(edits).length > 0 ||
    records.some((record) => record.id === null && !record._draft);

  const loadRecords = useCallback(async () => {
    const response = await fetch(`/api/admin/collections/${collection}`, {
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذّر تحميل المحتوى.");
    setRecords(data.records);
    setLoading(false);
  }, [collection]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadRecords().catch((cause: unknown) => {
        setError(
          cause instanceof Error ? cause.message : "تعذّر تحميل المحتوى.",
        );
        setLoading(false);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadRecords]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [hasUnsavedChanges]);

  const sortedRecords = useMemo(
    () =>
      [...records].sort((a, b) => {
        const aPayload = valuesFor(a);
        const bPayload = valuesFor(b);
        const aOrder =
          typeof aPayload.sortOrder === "number" ? aPayload.sortOrder : 0;
        const bOrder =
          typeof bPayload.sortOrder === "number" ? bPayload.sortOrder : 0;
        return aOrder - bOrder || Number(a.id ?? 0) - Number(b.id ?? 0);
      }),
    [records],
  );

  const activeRecord =
    sortedRecords.find((record) => keyFor(record) === activeKey) ?? null;
  const activeValues = activeRecord
    ? (edits[keyFor(activeRecord)] ?? valuesFor(activeRecord))
    : null;
  const draft = activeRecord?._draft;
  const entityId = activeRecord ? entityIdFor(activeRecord) : null;

  function updateValue(key: string, value: unknown) {
    if (!activeRecord) return;
    const recordKey = keyFor(activeRecord);
    setEdits((current) => ({
      ...current,
      [recordKey]: {
        ...(current[recordKey] ?? valuesFor(activeRecord)),
        [key]: value,
      },
    }));
    setMessage("");
  }

  function addItem() {
    const localKey = `local-${crypto.randomUUID()}`;
    const record: CollectionRecord = {
      id: null,
      localKey,
      ...structuredClone(blankRecords[collection]),
    };
    setRecords((current) => [...current, record]);
    setActiveKey(localKey);
  }

  async function saveDraft(operation: "upsert" | "delete" = "upsert") {
    if (!activeRecord || !activeValues) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/collections/${collection}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          entityId,
          operation,
          payload: activeValues,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر حفظ المسودة.");
        return;
      }
      const newEntityId = data.entityId as string;
      setEdits({});
      await loadRecords();
      setActiveKey(`collection:${collection}:${newEntityId}`);
      setMessage("تم حفظ المسودة؛ لم يتغير الموقع المنشور.");
    } catch {
      setError("تعذّر حفظ المسودة.");
    } finally {
      setBusy(false);
    }
  }

  async function publishDraft() {
    const draftKey = activeRecord?._draft?.draftKey;
    if (!activeRecord || !draftKey) return;
    if (
      !window.confirm(
        draft?.operation === "delete"
          ? "سيُحذف هذا المحتوى من الموقع عند التأكيد. متابعة؟"
          : "سيظهر هذا المحتوى للزوار بعد النشر. متابعة؟",
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const pendingValues = edits[keyFor(activeRecord)];
      if (pendingValues && draft?.operation !== "delete") {
        const saveResponse = await fetch(
          `/api/admin/collections/${collection}`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              entityId,
              operation: "upsert",
              payload: pendingValues,
            }),
          },
        );
        const saveData = await saveResponse.json();
        if (!saveResponse.ok) {
          setError(saveData.message || "تعذّر حفظ التعديلات قبل النشر.");
          return;
        }
      }
      const response = await fetch(
        `/api/admin/collections/${collection}/publish`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ draftKey }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر نشر المحتوى.");
        return;
      }
      setEdits({});
      setActiveKey(null);
      await loadRecords();
      setMessage("تم نشر التغيير وتحديث صفحات الموقع.");
    } catch {
      setError("تعذّر نشر المحتوى.");
    } finally {
      setBusy(false);
    }
  }

  async function discardDraft() {
    if (!activeRecord || !entityId || !draft) return;
    if (!window.confirm("سيتم حذف المسودة غير المنشورة فقط. متابعة؟")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `/api/admin/collections/${collection}?entityId=${encodeURIComponent(entityId)}`,
        { method: "DELETE" },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر حذف المسودة.");
        return;
      }
      setEdits({});
      setActiveKey(null);
      await loadRecords();
      setMessage("تم حذف المسودة، وبقي المحتوى المنشور كما هو.");
    } catch {
      setError("تعذّر حذف المسودة.");
    } finally {
      setBusy(false);
    }
  }

  async function copyToOtherLocale() {
    if (
      !activeRecord ||
      !activeValues ||
      !entityId ||
      collection === "plans" ||
      collection === "addons"
    ) {
      return;
    }
    const locale = activeValues.locale === "ar" ? "en" : "ar";
    const payload = { ...activeValues, locale };
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/collections/${collection}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ entityId: null, operation: "upsert", payload }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر إنشاء نسخة اللغة الأخرى.");
        return;
      }
      setEdits({});
      await loadRecords();
      setActiveKey(`collection:${collection}:${data.entityId}`);
      setMessage(
        `أُنشئت مسودة ${locale === "ar" ? "العربية" : "English"}؛ راجع الترجمة قبل النشر.`,
      );
    } catch {
      setError("تعذّر إنشاء نسخة اللغة الأخرى.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="admin-muted">جارٍ تحميل المحتوى…</p>;

  return (
    <div className="admin-form">
      <nav className="admin-collection-tabs" aria-label="أنواع المحتوى">
        {(Object.keys(collectionLabels) as CollectionName[]).map((name) => (
          <Link
            aria-current={name === collection ? "page" : undefined}
            href={`/admin/catalog/${name}`}
            key={name}
          >
            {collectionLabels[name]}
          </Link>
        ))}
      </nav>

      {message ? (
        <p className="admin-notice" role="status">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="admin-error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="admin-card">
        <div className="admin-collection-heading">
          <div>
            <h2>{collectionLabels[collection]}</h2>
            <p className="admin-muted">
              احفظ التغييرات كمسودة، ثم انشرها عند مراجعتها. السعر يعرض بالأرقام
              الغربية والدينار العراقي.
            </p>
          </div>
          <button className="admin-button" onClick={addItem} type="button">
            إضافة عنصر
          </button>
        </div>
        {sortedRecords.length ? (
          <div className="admin-collection-list">
            {sortedRecords.map((record, index) => {
              const payload = valuesFor(record);
              const key = keyFor(record);
              const title =
                String(
                  payload.name ??
                    payload.title ??
                    payload.question ??
                    payload.slug ??
                    `عنصر ${index + 1}`,
                ) || `عنصر ${index + 1}`;
              const selected = activeKey === key;
              return (
                <button
                  className={`admin-collection-item${selected ? " is-active" : ""}`}
                  key={key}
                  onClick={() => setActiveKey(key)}
                  type="button"
                >
                  <strong>{title}</strong>
                  <span className="admin-muted">
                    {record._draft?.operation === "delete"
                      ? "مسودة حذف"
                      : record._draft
                        ? "تغييرات غير منشورة"
                        : record.id === null
                          ? "مسودة جديدة"
                          : "منشور"}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="admin-muted">لا توجد عناصر بعد.</p>
        )}
      </section>

      {activeRecord && activeValues ? (
        <section className="admin-card admin-form">
          <div className="admin-collection-heading">
            <div>
              <h2>
                {activeRecord.id === null
                  ? "عنصر جديد"
                  : `تحرير #${activeRecord.id}`}
              </h2>
              {draft ? (
                <p className="admin-muted">
                  مسودة محفوظة ·{" "}
                  {new Date(draft.updatedAt).toLocaleString("en-GB")}
                </p>
              ) : null}
            </div>
            {collection !== "plans" && collection !== "addons" ? (
              <button
                className="admin-button admin-button-secondary admin-small-button"
                disabled={busy || activeRecord.id === null}
                onClick={copyToOtherLocale}
                type="button"
              >
                نسخ إلى اللغة الأخرى
              </button>
            ) : null}
          </div>

          {draft?.operation === "delete" ? (
            <p className="admin-error">
              توجد مسودة حذف لهذا العنصر. انشرها لإزالته من الموقع أو احذف
              المسودة لإبقاء النسخة الحالية.
            </p>
          ) : null}

          {draft?.operation !== "delete" ? (
            <div className="admin-form">
              {collectionFields.map((field) => {
                const value = activeValues[field.key];
                const help = helpForCollectionField(collection, field.key);
                if (field.type === "boolean") {
                  return (
                    <label className="admin-checkbox" key={field.key}>
                      <input
                        checked={value === true}
                        onChange={(event) =>
                          updateValue(field.key, event.target.checked)
                        }
                        type="checkbox"
                      />
                      {field.label}
                      <FieldHelp ar={help.ar} en={help.en} />
                    </label>
                  );
                }
                if (field.type === "locale") {
                  return (
                    <label className="admin-field" key={field.key}>
                      {field.label}
                      <select
                        value={String(value ?? "ar")}
                        onChange={(event) =>
                          updateValue(field.key, event.target.value)
                        }
                      >
                        <option value="ar">العربية</option>
                        <option value="en">English</option>
                      </select>
                      <FieldHelp ar={help.ar} en={help.en} />
                    </label>
                  );
                }
                if (field.type === "lines") {
                  const lines = Array.isArray(value) ? value.join("\n") : "";
                  return (
                    <label className="admin-field" key={field.key}>
                      {field.label}
                      <textarea
                        dir={field.direction ?? "auto"}
                        rows={5}
                        value={lines}
                        onChange={(event) =>
                          updateValue(
                            field.key,
                            event.target.value
                              .split("\n")
                              .map((item) => item.trim())
                              .filter(Boolean),
                          )
                        }
                      />
                      <FieldHelp ar={help.ar} en={help.en} />
                    </label>
                  );
                }
                if (field.type === "textarea") {
                  return (
                    <label className="admin-field" key={field.key}>
                      {field.label}
                      <textarea
                        dir={field.direction ?? "auto"}
                        rows={5}
                        value={String(value ?? "")}
                        onChange={(event) =>
                          updateValue(field.key, event.target.value)
                        }
                      />
                      <FieldHelp ar={help.ar} en={help.en} />
                    </label>
                  );
                }
                if (field.type === "number") {
                  const number = typeof value === "number" ? value : 0;
                  return (
                    <label className="admin-field" key={field.key}>
                      {field.label}
                      <input
                        dir="ltr"
                        min={0}
                        step={1}
                        type="number"
                        value={number}
                        onChange={(event) =>
                          updateValue(
                            field.key,
                            Math.max(0, Number(event.target.value) || 0),
                          )
                        }
                      />
                      {field.price ? (
                        <span className="admin-muted">{formatIqd(number)}</span>
                      ) : null}
                      <FieldHelp ar={help.ar} en={help.en} />
                    </label>
                  );
                }
                return (
                  <label className="admin-field" key={field.key}>
                    {field.label}
                    <input
                      dir={field.direction ?? "auto"}
                      type="text"
                      value={String(value ?? "")}
                      onChange={(event) =>
                        updateValue(
                          field.key,
                          field.nullable && !event.target.value
                            ? null
                            : event.target.value,
                        )
                      }
                    />
                    <FieldHelp ar={help.ar} en={help.en} />
                  </label>
                );
              })}
            </div>
          ) : null}

          <div className="admin-row-actions">
            <button
              className="admin-button admin-button-secondary"
              disabled={busy}
              onClick={() => saveDraft("upsert")}
              type="button"
            >
              حفظ كمسودة
            </button>
            {activeRecord.id !== null && draft?.operation !== "delete" ? (
              <button
                className="admin-button admin-button-danger"
                disabled={busy}
                onClick={() => saveDraft("delete")}
                type="button"
              >
                تجهيز الحذف
              </button>
            ) : null}
            {draft ? (
              <>
                <button
                  className="admin-button"
                  disabled={busy}
                  onClick={publishDraft}
                  type="button"
                >
                  نشر المسودة
                </button>
                <button
                  className="admin-link-button"
                  disabled={busy}
                  onClick={discardDraft}
                  type="button"
                >
                  حذف المسودة
                </button>
              </>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
