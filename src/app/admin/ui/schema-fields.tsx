"use client";

import type { ReactNode } from "react";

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

function SchemaField({
  schema,
  value,
  path,
  rootValue,
  r2Configured,
  imagePaths,
  onChange,
}: {
  schema: unknown;
  value: unknown;
  path: Array<string | number>;
  rootValue: unknown;
  r2Configured: boolean;
  imagePaths: string[];
  onChange: (nextValue: unknown) => void;
}): ReactNode {
  const definition = getDefinition(schema);
  const key = String(path.at(-1) ?? "content");
  const label = labelFor(key);
  const setValue = (nextValue: unknown) =>
    onChange(updateAtPath(rootValue, path, nextValue));

  if (definition.type === "optional" || definition.type === "nullable") {
    if (value === undefined || value === null) {
      return (
        <button
          className="admin-button admin-button-secondary admin-small-button"
          onClick={() =>
            setValue(
              defaultForSchema(definition.innerType),
            )
          }
          type="button"
        >
          إضافة {label}
        </button>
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
                value &&
                typeof value === "object" &&
                !Array.isArray(value)
                  ? (value as Record<string, unknown>)[childKey]
                  : undefined
              }
              path={[...path, childKey]}
              rootValue={rootValue}
              r2Configured={r2Configured}
              imagePaths={imagePaths}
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
        <div className="admin-form">
          {list.map((item, index) => (
            <div className="admin-array-item" key={`${path.join(".")}.${index}`}>
              <SchemaField
                schema={elementSchema}
                value={item}
                path={[...path, index]}
                rootValue={rootValue}
                r2Configured={r2Configured}
                imagePaths={imagePaths}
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
            onClick={() =>
              setValue([...list, defaultForSchema(elementSchema)])
            }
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
      </label>
    );
  }

  if (definition.type === "enum") {
    const options = Object.values(definition.entries ?? {});
    return (
      <label className="admin-field">
        {label}
        <select
          value={typeof value === "string" ? value : options[0] ?? ""}
          onChange={(event) => setValue(event.target.value)}
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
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
      onChange={(nextValue) =>
        onChange(
          nextValue && typeof nextValue === "object" && !Array.isArray(nextValue)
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
