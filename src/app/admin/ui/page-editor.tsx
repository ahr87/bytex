"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { sectionContentSchemas } from "@/lib/content/section-schemas";
import { sectionTypes, type SectionType } from "@/lib/content/types";
import { SitePageView } from "@/components/site/site-page-view";
import type { SiteData } from "@/components/site/types";
import {
  createDefaultSectionContent,
  SchemaFields,
} from "@/app/admin/ui/schema-fields";
import { FieldHelp } from "./field-help";

type SectionDraft = {
  id: number | null;
  type: SectionType;
  sortOrder: number;
  visible: boolean;
  deleted: boolean;
  content: Record<string, unknown>;
};

type PageDraft = {
  slug: string;
  title: string;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl: string | null;
  sections: SectionDraft[];
};

type PageInfo = {
  id: number;
  locale: "ar" | "en";
  published: boolean;
  deletedAt: string | null;
};

type Revision = {
  id: number;
  action: string;
  createdAt: string;
  snapshot: Record<string, unknown>;
};

const sectionLabels: Record<SectionType, string> = {
  hero: "القسم الرئيسي",
  story_scroll: "قصة التمرير",
  problem: "المشكلة",
  features_grid: "شبكة المزايا",
  why_bytex: "لماذا BYTEX",
  process_steps: "خطوات العمل",
  pricing: "الأسعار",
  quote_calculator: "حاسبة العرض",
  portfolio: "معرض الأعمال",
  testimonials: "آراء العملاء",
  faq: "الأسئلة الشائعة",
  cta_band: "دعوة لاتخاذ إجراء",
  rich_text: "محتوى نصي",
  stats: "الإحصاءات",
  logos_marquee: "شعارات العملاء",
  benefits_marquee: "شريط المزايا",
  tech_stack: "التقنيات",
  security: "الأمان",
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function PageEditor({
  pageId,
  r2Configured,
}: {
  pageId: number;
  r2Configured: boolean;
}) {
  const [page, setPage] = useState<PageInfo | null>(null);
  const [draft, setDraft] = useState<PageDraft | null>(null);
  const [sourcePageId, setSourcePageId] = useState<number | null>(null);
  const [revisionsBySection, setRevisionsBySection] = useState<
    Record<number, Revision[]>
  >({});
  const [openRevisionSection, setOpenRevisionSection] = useState<number | null>(
    null,
  );
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadPage = useCallback(async () => {
    const [pageResponse, pageListResponse] = await Promise.all([
      fetch(`/api/admin/pages/${pageId}`, { cache: "no-store" }),
      fetch("/api/admin/pages", { cache: "no-store" }),
    ]);
    const [pageData, pageListData] = await Promise.all([
      pageResponse.json(),
      pageListResponse.json(),
    ]);
    if (!pageResponse.ok) {
      throw new Error(pageData.message || "تعذّر تحميل الصفحة.");
    }
    if (!pageListResponse.ok) {
      throw new Error(pageListData.message || "تعذّر تحميل قائمة الصفحات.");
    }
    setPage(pageData.page);
    setDraft(pageData.draft);
    setDirty(false);
    const group = pageListData.pages.find(
      (item: { slug: string }) => item.slug === pageData.draft.slug,
    );
    const otherLocale = pageData.page.locale === "ar" ? "en" : "ar";
    setSourcePageId(group?.locales?.[otherLocale]?.id ?? null);
    setLoading(false);
  }, [pageId]);

  useEffect(() => {
    if (!dirty) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [dirty]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadPage().catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "تعذّر تحميل الصفحة.");
        setLoading(false);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadPage]);

  const previewData = useMemo(() => {
    if (!page || !draft) return null;
    const visibleSections = draft.sections
      .filter((section) => section.visible && !section.deleted)
      .map((section, index) => ({
        id: section.id ?? -(index + 1),
        pageId: page.id,
        seedKey: null,
        type: section.type,
        sortOrder: section.sortOrder,
        visible: true,
        deletedAt: null,
        content: section.content,
        updatedAt: new Date(0),
      }));
    const preview = {
      page: {
        id: page.id,
        slug: draft.slug,
        locale: page.locale,
        title: draft.title,
        seoTitle: draft.seoTitle,
        seoDescription: draft.seoDescription,
        ogImageUrl: draft.ogImageUrl,
        published: true,
        deletedAt: null,
        sortOrder: 0,
      },
      locale: page.locale,
      settings: {
        id: 1,
        siteName: "BYTEX",
        whatsappNumber: "",
        email: "",
        instagramUrl: "",
        defaultSeoTitle: draft.seoTitle ?? "",
        defaultSeoDescription: draft.seoDescription ?? "",
        defaultSeoTitleEn: "",
        defaultSeoDescriptionEn: "",
        ogImageUrl: draft.ogImageUrl ?? "",
        ogImageUrlEn: "",
        metaPixelId: null,
        ecommerceLicenseNumber: "",
        socialLinks: {},
        primaryCtaText: "",
        primaryCtaTextEn: "",
        maintenanceMode: false,
      },
      navigation: [],
      sections: visibleSections,
      homeChrome: visibleSections,
      plans: [],
      addons: [],
      faqs: [],
      portfolio: [],
      testimonials: [],
    };
    return preview as unknown as SiteData;
  }, [draft, page]);

  function updateDraft(updater: (current: PageDraft) => PageDraft) {
    setDraft((current) => (current ? updater(current) : current));
    setDirty(true);
    setMessage("");
  }

  function updateSection(index: number, patch: Partial<SectionDraft>) {
    updateDraft((current) => ({
      ...current,
      sections: current.sections.map((section, itemIndex) =>
        itemIndex === index ? { ...section, ...patch } : section,
      ),
    }));
  }

  function moveSection(index: number, direction: -1 | 1) {
    if (!draft) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= draft.sections.length) return;
    const sections = [...draft.sections];
    [sections[index], sections[nextIndex]] = [
      sections[nextIndex],
      sections[index],
    ];
    updateDraft((current) => ({
      ...current,
      sections: sections.map((section, sortOrder) => ({
        ...section,
        sortOrder,
      })),
    }));
  }

  function duplicateSection(index: number) {
    updateDraft((current) => {
      const source = current.sections[index];
      const duplicate = {
        ...source,
        id: null,
        content: structuredClone(source.content),
        sortOrder: index + 1,
      };
      const sections = [...current.sections];
      sections.splice(index + 1, 0, duplicate);
      return {
        ...current,
        sections: sections.map((section, sortOrder) => ({
          ...section,
          sortOrder,
        })),
      };
    });
  }

  function addSection(type: SectionType) {
    updateDraft((current) => ({
      ...current,
      sections: [
        ...current.sections,
        {
          id: null,
          type,
          sortOrder: current.sections.length,
          visible: true,
          deleted: false,
          content: createDefaultSectionContent(sectionContentSchemas[type]),
        },
      ],
    }));
  }

  async function saveDraft() {
    if (!draft) return false;
    const response = await fetch(`/api/admin/pages/${pageId}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(draft),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.message || "تعذّر حفظ المسودة.");
      return false;
    }
    setMessage("تم حفظ المسودة فقط؛ لم يتغير الموقع المنشور.");
    setError("");
    setDirty(false);
    return true;
  }

  async function handleSave() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await saveDraft();
    } catch {
      setError("تعذّر حفظ المسودة.");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!window.confirm("سيظهر هذا المحتوى للزوار بعد النشر. متابعة؟")) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!(await saveDraft())) return;
      const response = await fetch(`/api/admin/pages/${pageId}/publish`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "publish" }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر نشر الصفحة.");
        return;
      }
      setMessage("تم نشر الصفحة وتحديث ذاكرة الموقع.");
      await loadPage();
    } catch {
      setError("تعذّر نشر الصفحة.");
    } finally {
      setBusy(false);
    }
  }

  async function unpublish() {
    if (
      !window.confirm("لن تظهر هذه الصفحة للزوار حتى تنشرها مجددًا. متابعة؟")
    ) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/pages/${pageId}/publish`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "unpublish" }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر إلغاء النشر.");
        return;
      }
      setPage((current) =>
        current ? { ...current, published: false } : current,
      );
      setMessage("تم إلغاء نشر الصفحة.");
    } catch {
      setError("تعذّر إلغاء النشر.");
    } finally {
      setBusy(false);
    }
  }

  async function softDelete() {
    if (
      !window.confirm(
        "سيتم إخفاء الصفحة عن الزوار. يمكن استعادتها لاحقًا بنشرها من جديد. متابعة؟",
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/pages/${pageId}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر حذف الصفحة.");
        return;
      }
      setPage((current) =>
        current
          ? {
              ...current,
              published: false,
              deletedAt: new Date().toISOString(),
            }
          : current,
      );
      setMessage("تم إخفاء الصفحة مع الاحتفاظ ببياناتها.");
    } catch {
      setError("تعذّر حذف الصفحة.");
    } finally {
      setBusy(false);
    }
  }

  async function loadRevisions(sectionId: number) {
    setError("");
    setOpenRevisionSection(sectionId);
    try {
      const response = await fetch(
        `/api/admin/sections/${sectionId}/revisions`,
        { cache: "no-store" },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر تحميل النسخ السابقة.");
        return;
      }
      setRevisionsBySection((current) => ({
        ...current,
        [sectionId]: data.revisions,
      }));
    } catch {
      setError("تعذّر تحميل النسخ السابقة.");
    }
  }

  async function restoreRevision(sectionId: number, revision: Revision) {
    if (
      !window.confirm(
        "سيتم وضع النسخة المختارة في مسودة الصفحة. ستُستبدل التعديلات غير المحفوظة لهذا القسم.",
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/sections/${sectionId}/restore`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ revisionId: revision.id }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر استعادة النسخة.");
        return;
      }
      setMessage(
        "أضيفت النسخة إلى مسودة الصفحة. احفظها ثم انشرها عند الجاهزية.",
      );
      await loadPage();
    } catch {
      setError("تعذّر استعادة النسخة.");
    } finally {
      setBusy(false);
    }
  }

  async function copyFromOtherLanguage() {
    if (!page || !sourcePageId) return;
    if (
      !window.confirm(
        "سيتم استبدال مسودة هذه اللغة بنسخة من اللغة الأخرى. متابعة؟",
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/pages/copy", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sourcePageId,
          targetLocale: page.locale,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر نسخ المحتوى.");
        return;
      }
      await loadPage();
      setMessage("تم نسخ المحتوى إلى المسودة. ترجم النصوص قبل النشر.");
    } catch {
      setError("تعذّر نسخ المحتوى.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="admin-muted">جارٍ تحميل محرر الصفحة…</p>;
  }
  if (!page || !draft) {
    return (
      <div className="admin-card">
        <p className="admin-error">{error || "تعذّر العثور على الصفحة."}</p>
        <Link href="/admin/pages">العودة إلى الصفحات</Link>
      </div>
    );
  }

  return (
    <div className="admin-form">
      <div className="admin-editor-toolbar">
        <div>
          <h1 className="admin-page-title">{draft.title}</h1>
          <p className="admin-page-subtitle">
            {page.locale === "ar" ? "العربية" : "English"} ·{" "}
            {page.published ? "منشورة" : "غير منشورة"}
            {page.deletedAt ? " · مخفية" : ""}
          </p>
          {draft.slug === "privacy" || draft.slug === "terms" ? (
            <p className="admin-notice mt-3" role="note">
              يتطلب مراجعة قانونية قبل النشر · Requires legal review before
              publication
            </p>
          ) : null}
        </div>
        <div className="admin-row-actions">
          <Link
            className="admin-button admin-button-secondary"
            href="/admin/pages"
          >
            العودة
          </Link>
          {sourcePageId ? (
            <button
              className="admin-button admin-button-secondary"
              disabled={busy}
              onClick={copyFromOtherLanguage}
              type="button"
            >
              نسخ من اللغة الأخرى
            </button>
          ) : null}
          <button
            className="admin-button admin-button-secondary"
            disabled={busy}
            onClick={handleSave}
            type="button"
          >
            {busy ? "جارٍ الحفظ…" : "حفظ كمسودة"}
          </button>
          {page.published ? (
            <button
              className="admin-button admin-button-secondary"
              disabled={busy}
              onClick={unpublish}
              type="button"
            >
              إلغاء النشر
            </button>
          ) : null}
          <button
            className="admin-button"
            disabled={busy}
            onClick={publish}
            type="button"
          >
            نشر الصفحة
          </button>
        </div>
      </div>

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

      <div className="admin-editor-grid">
        <div className="admin-editor-fields">
          <section className="admin-card admin-form">
            <h2>بيانات الصفحة</h2>
            <label className="admin-field">
              عنوان الصفحة
              <input
                value={draft.title}
                onChange={(event) =>
                  updateDraft((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
              />
              <FieldHelp
                ar="يظهر في الإدارة والتنقل، وكعنوان احتياطي للصفحة."
                en="Shown in admin and navigation; fallback page heading."
              />
            </label>
            <label className="admin-field">
              رمز الصفحة
              <input
                dir="ltr"
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                value={draft.slug}
                onChange={(event) =>
                  updateDraft((current) => ({
                    ...current,
                    slug: event.target.value.toLowerCase(),
                  }))
                }
              />
              <FieldHelp
                ar="يحدد مسار الصفحة في رابط الموقع."
                en="Sets the page path in the site URL."
              />
            </label>
            <label className="admin-field">
              عنوان SEO
              <input
                value={draft.seoTitle ?? ""}
                onChange={(event) =>
                  updateDraft((current) => ({
                    ...current,
                    seoTitle: event.target.value || null,
                  }))
                }
              />
              <FieldHelp
                ar="للمتصفح وGoogle؛ يتقدم على الافتراضي. الفراغ يستخدمه."
                en="Browser tab and Google; overrides Settings default. Blank uses it."
              />
            </label>
            <label className="admin-field">
              وصف SEO
              <textarea
                rows={3}
                value={draft.seoDescription ?? ""}
                onChange={(event) =>
                  updateDraft((current) => ({
                    ...current,
                    seoDescription: event.target.value || null,
                  }))
                }
              />
              <FieldHelp
                ar="لوصف نتائج البحث؛ يتقدم على الافتراضي. الفراغ يستخدمه."
                en="Search result description; overrides Settings default. Blank uses it."
              />
            </label>
            <label className="admin-field">
              صورة المشاركة الاجتماعية
              <input
                dir="ltr"
                list="admin-image-paths"
                value={draft.ogImageUrl ?? ""}
                onChange={(event) =>
                  updateDraft((current) => ({
                    ...current,
                    ogImageUrl: event.target.value || null,
                  }))
                }
              />
              <FieldHelp
                ar="للمشاركة الاجتماعية؛ تتقدم على الافتراضية. الفراغ يستخدمها."
                en="Social share image; overrides Settings default. Blank uses it."
              />
              <datalist id="admin-image-paths">
                <option value="/brand/3d/hero-phone.webp" />
                <option value="/brand/3d/custom-design.webp" />
                <option value="/brand/3d/ads-growth.webp" />
                <option value="/brand/3d/security-shield.webp" />
              </datalist>
              {!r2Configured ? (
                <span className="admin-muted">
                  تخزين R2 غير مهيأ. يمكنك اختيار مسار صورة موجود من القائمة أو
                  إدخال مسار /brand/ يدويًا.
                </span>
              ) : null}
            </label>
          </section>

          <section className="admin-card admin-form">
            <div className="admin-section-heading">
              <h2>الأقسام</h2>
              <label className="admin-field">
                إضافة قسم
                <select
                  value=""
                  onChange={(event) => {
                    const type = event.target.value as SectionType;
                    if (sectionTypes.includes(type)) addSection(type);
                    event.target.value = "";
                  }}
                >
                  <option value="" disabled>
                    اختر نوع القسم
                  </option>
                  {sectionTypes.map((type) => (
                    <option key={type} value={type}>
                      {sectionLabels[type]}
                    </option>
                  ))}
                </select>
                <FieldHelp
                  ar="يضيف قسمًا إلى الصفحة؛ يظهر للزوار بعد نشره."
                  en="Adds a section to the page; visitors see it after publication."
                />
              </label>
            </div>
            {draft.sections.map((section, index) => (
              <article
                className={`admin-section-card${section.deleted ? " is-deleted" : ""}`}
                key={`${section.id ?? "new"}-${index}`}
              >
                <div className="admin-section-heading">
                  <div>
                    <h3>
                      {index + 1}. {sectionLabels[section.type]}
                    </h3>
                    <span className="admin-muted" dir="ltr">
                      {section.type}
                    </span>
                  </div>
                  <div className="admin-section-actions">
                    <button
                      className="admin-button admin-button-secondary admin-small-button"
                      disabled={index === 0}
                      onClick={() => moveSection(index, -1)}
                      type="button"
                    >
                      للأعلى
                    </button>
                    <button
                      className="admin-button admin-button-secondary admin-small-button"
                      disabled={index === draft.sections.length - 1}
                      onClick={() => moveSection(index, 1)}
                      type="button"
                    >
                      للأسفل
                    </button>
                    <button
                      className="admin-button admin-button-secondary admin-small-button"
                      onClick={() => duplicateSection(index)}
                      type="button"
                    >
                      تكرار
                    </button>
                    {section.id ? (
                      <button
                        className="admin-button admin-button-secondary admin-small-button"
                        onClick={() =>
                          openRevisionSection === section.id
                            ? setOpenRevisionSection(null)
                            : loadRevisions(section.id!)
                        }
                        type="button"
                      >
                        النسخ السابقة
                      </button>
                    ) : null}
                    <button
                      className="admin-button admin-button-secondary admin-small-button"
                      onClick={() =>
                        updateSection(index, { visible: !section.visible })
                      }
                      type="button"
                    >
                      {section.visible ? "إخفاء" : "إظهار"}
                    </button>
                    <button
                      className="admin-button admin-button-danger admin-small-button"
                      onClick={() =>
                        updateSection(index, { deleted: !section.deleted })
                      }
                      type="button"
                    >
                      {section.deleted ? "استعادة" : "حذف"}
                    </button>
                  </div>
                </div>

                {section.deleted ? (
                  <p className="admin-muted">
                    هذا القسم سيُحذف من النسخة المنشورة عند نشر المسودة.
                  </p>
                ) : (
                  <SchemaFields
                    schema={sectionContentSchemas[section.type]}
                    value={section.content}
                    r2Configured={r2Configured}
                    hiddenOptionalKeys={
                      draft.slug === "profit" ? [] : ["profitCalculator"]
                    }
                    onChange={(content) => updateSection(index, { content })}
                  />
                )}

                {section.id &&
                openRevisionSection === section.id &&
                revisionsBySection[section.id] ? (
                  <div className="admin-form">
                    <h4>آخر النسخ المحفوظة</h4>
                    {revisionsBySection[section.id].length ? (
                      revisionsBySection[section.id].map((revision) => (
                        <div className="admin-revision-row" key={revision.id}>
                          <span className="admin-muted" dir="ltr">
                            {formatDate(revision.createdAt)} · {revision.action}
                          </span>
                          <button
                            className="admin-button admin-button-secondary admin-small-button"
                            disabled={busy}
                            onClick={() =>
                              restoreRevision(section.id!, revision)
                            }
                            type="button"
                          >
                            استعادة إلى المسودة
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="admin-muted">
                        لا توجد نسخ سابقة بعد النشر.
                      </p>
                    )}
                  </div>
                ) : null}
              </article>
            ))}
            {!draft.sections.length ? (
              <p className="admin-muted">أضف قسمًا للبدء ببناء الصفحة.</p>
            ) : null}
          </section>

          {draft.slug !== "home" ? (
            <section className="admin-card">
              <h2>إجراءات الصفحة</h2>
              <button
                className="admin-button admin-button-danger"
                disabled={busy || Boolean(page.deletedAt)}
                onClick={softDelete}
                type="button"
              >
                إخفاء الصفحة
              </button>
            </section>
          ) : null}
        </div>

        <aside className="admin-editor-preview">
          <section className="admin-card">
            <h2>معاينة المسودة</h2>
            <p className="admin-muted">
              تتغير المعاينة مع تعديلاتك ولا تؤثر في الموقع المنشور.
            </p>
            <div
              className="admin-preview-frame"
              dir={page.locale === "ar" ? "rtl" : "ltr"}
            >
              {previewData ? (
                <SitePageView
                  data={previewData}
                  includeStructuredData={false}
                />
              ) : null}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
