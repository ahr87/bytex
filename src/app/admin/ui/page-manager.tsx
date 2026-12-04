"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FieldHelp } from "./field-help";

type LocalePage = {
  id: number;
  title: string;
  published: boolean;
  deletedAt: string | null;
  draftUpdatedAt: string | null;
};

type PageGroup = {
  slug: string;
  locales: Partial<Record<"ar" | "en", LocalePage>>;
  missingLocales: Array<"ar" | "en">;
};

function localeName(locale: "ar" | "en") {
  return locale === "ar" ? "العربية" : "English";
}

export default function PageManager() {
  const router = useRouter();
  const [pages, setPages] = useState<PageGroup[]>([]);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [locale, setLocale] = useState<"ar" | "en">("ar");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const loadPages = useCallback(async () => {
    const response = await fetch("/api/admin/pages", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذّر تحميل الصفحات.");
    setPages(data.pages);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadPages().catch((cause: unknown) => {
        setError(
          cause instanceof Error ? cause.message : "تعذّر تحميل الصفحات.",
        );
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadPages]);

  async function createPage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: slug.trim().toLowerCase(),
          title: title.trim(),
          locale,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر إنشاء الصفحة.");
        return;
      }
      router.push(`/admin/pages/${data.id}`);
      router.refresh();
    } catch {
      setError("تعذّر إنشاء الصفحة.");
    } finally {
      setBusy(false);
    }
  }

  async function copyTranslation(
    source: LocalePage,
    sourceLocale: "ar" | "en",
    group: PageGroup,
  ) {
    const targetLocale = sourceLocale === "ar" ? "en" : "ar";
    const existingTarget = group.locales[targetLocale];
    const confirmText = existingTarget
      ? `سيتم استبدال مسودة ${localeName(targetLocale)} الحالية بنسخة من ${localeName(sourceLocale)}. متابعة؟`
      : `إنشاء مسودة ${localeName(targetLocale)} بنسخ محتوى ${localeName(sourceLocale)}؟`;
    if (!window.confirm(confirmText)) return;

    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/pages/copy", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sourcePageId: source.id, targetLocale }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر نسخ محتوى الصفحة.");
        return;
      }
      setMessage(
        `تم تجهيز مسودة ${localeName(targetLocale)}. راجع النصوص قبل النشر.`,
      );
      await loadPages();
      router.push(`/admin/pages/${data.id}`);
    } catch {
      setError("تعذّر نسخ محتوى الصفحة.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-form">
      <section className="admin-card">
        <h2>إنشاء صفحة</h2>
        <p className="admin-muted">
          الصفحة الجديدة غير منشورة. لن تظهر للزوار قبل اختيار النشر.
        </p>
        <form className="admin-inline" onSubmit={createPage}>
          <label className="admin-field">
            رمز الصفحة
            <input
              autoComplete="off"
              dir="ltr"
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              placeholder="privacy-policy"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              required
            />
            <FieldHelp
              ar="يحدد مسار الصفحة في رابط الموقع."
              en="Sets the page path in the site URL."
            />
          </label>
          <label className="admin-field">
            عنوان الصفحة
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
            <FieldHelp
              ar="يظهر في الإدارة والتنقل، ويكون عنوان الصفحة عند غياب عنوان قسم."
              en="Shown in admin and navigation; used as the page heading if no section heading exists."
            />
          </label>
          <label className="admin-field">
            اللغة
            <select
              value={locale}
              onChange={(event) => setLocale(event.target.value as "ar" | "en")}
            >
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>
            <FieldHelp
              ar="تحدد لغة محتوى الصفحة الذي يراه الزوار."
              en="Sets the language of page content visitors see."
            />
          </label>
          <button className="admin-button" disabled={busy} type="submit">
            إنشاء مسودة
          </button>
        </form>
      </section>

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
        <h2>الصفحات والترجمات</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>الصفحة</th>
                <th>العربية</th>
                <th>English</th>
                <th>نسخ الترجمة</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((group) => (
                <tr key={group.slug}>
                  <td>
                    <strong>{group.slug}</strong>
                  </td>
                  {(["ar", "en"] as const).map((lang) => {
                    const page = group.locales[lang];
                    return (
                      <td key={lang}>
                        {page ? (
                          <div className="admin-page-cell">
                            <strong>{page.title}</strong>
                            <span className="admin-muted">
                              {page.deletedAt
                                ? "محذوفة"
                                : page.published
                                  ? "منشورة"
                                  : "مسودة"}
                              {page.draftUpdatedAt ? " · توجد تعديلات" : ""}
                            </span>
                            <button
                              className="admin-button admin-button-secondary admin-small-button"
                              onClick={() =>
                                router.push(`/admin/pages/${page.id}`)
                              }
                              type="button"
                            >
                              تحرير
                            </button>
                          </div>
                        ) : (
                          <span className="admin-muted">ترجمة ناقصة</span>
                        )}
                      </td>
                    );
                  })}
                  <td>
                    <div className="admin-row-actions">
                      {group.locales.ar ? (
                        <button
                          className="admin-button admin-button-secondary admin-small-button"
                          disabled={busy}
                          onClick={() =>
                            copyTranslation(group.locales.ar!, "ar", group)
                          }
                          type="button"
                        >
                          نسخ AR → EN
                        </button>
                      ) : null}
                      {group.locales.en ? (
                        <button
                          className="admin-button admin-button-secondary admin-small-button"
                          disabled={busy}
                          onClick={() =>
                            copyTranslation(group.locales.en!, "en", group)
                          }
                          type="button"
                        >
                          نسخ EN → AR
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {pages.length === 0 ? (
                <tr>
                  <td colSpan={4}>لا توجد صفحات بعد.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
