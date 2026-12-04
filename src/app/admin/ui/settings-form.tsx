"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FieldHelp } from "./field-help";

type SiteSettings = {
  siteName: string;
  whatsappNumber: string;
  email: string;
  instagramUrl: string;
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  defaultSeoTitleEn: string;
  defaultSeoDescriptionEn: string;
  ogImageUrl: string;
  ogImageUrlEn: string;
  metaPixelId: string | null;
  leadAlertEmail: string;
  ecommerceLicenseNumber: string;
  socialLinks: Record<string, string>;
  primaryCtaText: string;
  primaryCtaTextEn: string;
  maintenanceMode: boolean;
};

const socialFields = [
  ["instagram", "إنستغرام"],
  ["facebook", "فيسبوك"],
  ["tiktok", "تيك توك"],
  ["linkedin", "لينكدإن"],
] as const;

export default function SettingsForm({
  r2Configured,
}: {
  r2Configured: boolean;
}) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [initialMaintenanceMode, setInitialMaintenanceMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [testingAlert, setTestingAlert] = useState(false);
  const [alertTestMessage, setAlertTestMessage] = useState("");

  const loadSettings = useCallback(async () => {
    const response = await fetch("/api/admin/settings", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذّر تحميل الإعدادات.");
    setSettings(data.settings);
    setInitialMaintenanceMode(data.settings.maintenanceMode);
    setDirty(false);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadSettings().catch((cause: unknown) => {
        setError(
          cause instanceof Error ? cause.message : "تعذّر تحميل الإعدادات.",
        );
        setLoading(false);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSettings]);

  useEffect(() => {
    if (!dirty) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [dirty]);

  function update<K extends keyof SiteSettings>(
    key: K,
    value: SiteSettings[K],
  ) {
    setSettings((current) =>
      current ? { ...current, [key]: value } : current,
    );
    setDirty(true);
    setMessage("");
  }

  function updateSocial(key: string, value: string) {
    setSettings((current) =>
      current
        ? {
            ...current,
            socialLinks: { ...current.socialLinks, [key]: value },
          }
        : current,
    );
    setDirty(true);
    setMessage("");
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;
    if (
      settings.maintenanceMode !== initialMaintenanceMode &&
      !window.confirm(
        settings.maintenanceMode
          ? "سيظهر للزوار إشعار «قريبًا / Coming soon» بدل الموقع. متابعة؟"
          : "سيعود الموقع الكامل للزوار. متابعة؟",
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر حفظ الإعدادات.");
        return;
      }
      setSettings(data.settings);
      setInitialMaintenanceMode(data.settings.maintenanceMode);
      setDirty(false);
      setMessage("تم حفظ الإعدادات وتحديث الصفحات المنشورة.");
    } catch {
      setError("تعذّر حفظ الإعدادات.");
    } finally {
      setSaving(false);
    }
  }

  async function sendTestAlert() {
    setTestingAlert(true);
    setAlertTestMessage("");
    try {
      const response = await fetch("/api/admin/settings/test-alert", {
        method: "POST",
        headers: { "content-type": "application/json" },
      });
      const data = await response.json();
      setAlertTestMessage(
        response.ok
          ? "تم إرسال رسالة الاختبار. / Test alert sent."
          : data.message || "تعذّر إرسال رسالة الاختبار. / Test alert failed.",
      );
    } catch {
      setAlertTestMessage("تعذّر إرسال رسالة الاختبار. / Test alert failed.");
    } finally {
      setTestingAlert(false);
    }
  }

  if (loading) return <p className="admin-muted">جارٍ تحميل الإعدادات…</p>;
  if (!settings) {
    return <p className="admin-error">{error || "تعذّر تحميل الإعدادات."}</p>;
  }

  return (
    <form className="admin-form" onSubmit={saveSettings}>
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

      <section className="admin-card admin-form">
        <h2>التواصل والهوية</h2>
        <label className="admin-field">
          اسم الموقع
          <input
            value={settings.siteName}
            onChange={(event) => update("siteName", event.target.value)}
            required
          />
          <FieldHelp
            ar="يظهر في هوية الموقع والترويسة والتذييل."
            en="Shown in the site identity, header, and footer."
          />
        </label>
        <div className="admin-inline">
          <label className="admin-field">
            رقم واتساب
            <input
              dir="ltr"
              value={settings.whatsappNumber}
              onChange={(event) => update("whatsappNumber", event.target.value)}
            />
            <FieldHelp
              ar="يُستخدم في أزرار التواصل وطلبات عروض الأسعار."
              en="Used by contact buttons and quote requests."
            />
          </label>
          <label className="admin-field">
            البريد الإلكتروني
            <input
              dir="ltr"
              type="email"
              value={settings.email}
              onChange={(event) => update("email", event.target.value)}
            />
            <FieldHelp
              ar="يظهر كرابط تواصل في الموقع."
              en="Shown as a contact link on the site."
            />
          </label>
        </div>
        <label className="admin-field">
          رابط إنستغرام
          <input
            dir="ltr"
            value={settings.instagramUrl}
            onChange={(event) => update("instagramUrl", event.target.value)}
          />
          <FieldHelp
            ar="وجهة رابط إنستغرام في الموقع."
            en="Destination for the site's Instagram link."
          />
        </label>
        <div className="admin-grid admin-social-grid">
          {socialFields.map(([key, label]) => (
            <label className="admin-field" key={key}>
              {label}
              <input
                dir="ltr"
                value={settings.socialLinks[key] ?? ""}
                onChange={(event) => updateSocial(key, event.target.value)}
              />
              <FieldHelp
                ar="وجهة أيقونة هذا الحساب في تذييل الموقع."
                en="Destination for this account icon in the site footer."
              />
            </label>
          ))}
        </div>
      </section>

      <section className="admin-card admin-form">
        <h2>محركات البحث والمشاركة</h2>
        <label className="admin-field">
          عنوان SEO بالعربية
          <input
            value={settings.defaultSeoTitle}
            onChange={(event) => update("defaultSeoTitle", event.target.value)}
          />
          <FieldHelp
            ar="عنوان المتصفح وGoogle الافتراضي؛ عنوان SEO للصفحة يتقدم عليه."
            en="Default browser and Google title; page SEO titles override it."
          />
        </label>
        <label className="admin-field">
          وصف SEO بالعربية
          <textarea
            rows={3}
            value={settings.defaultSeoDescription}
            onChange={(event) =>
              update("defaultSeoDescription", event.target.value)
            }
          />
          <FieldHelp
            ar="وصف البحث الافتراضي؛ وصف SEO للصفحة يتقدم عليه."
            en="Default search description; page SEO descriptions override it."
          />
        </label>
        <label className="admin-field">
          SEO title in English
          <input
            dir="ltr"
            value={settings.defaultSeoTitleEn}
            onChange={(event) =>
              update("defaultSeoTitleEn", event.target.value)
            }
          />
          <FieldHelp
            ar="عنوان المتصفح وGoogle الافتراضي للصفحات الإنجليزية."
            en="Default browser and Google title for English pages."
          />
        </label>
        <label className="admin-field">
          SEO description in English
          <textarea
            dir="ltr"
            rows={3}
            value={settings.defaultSeoDescriptionEn}
            onChange={(event) =>
              update("defaultSeoDescriptionEn", event.target.value)
            }
          />
          <FieldHelp
            ar="وصف البحث الافتراضي للصفحات الإنجليزية."
            en="Default search description for English pages."
          />
        </label>
        <div className="admin-inline">
          <label className="admin-field">
            صورة المشاركة بالعربية
            <input
              dir="ltr"
              list="settings-image-paths"
              value={settings.ogImageUrl}
              onChange={(event) => update("ogImageUrl", event.target.value)}
            />
            <FieldHelp
              ar="الصورة التي تظهر عند مشاركة الصفحات العربية."
              en="Image shown when Arabic pages are shared."
            />
          </label>
          <label className="admin-field">
            Social image in English
            <input
              dir="ltr"
              list="settings-image-paths"
              value={settings.ogImageUrlEn}
              onChange={(event) => update("ogImageUrlEn", event.target.value)}
            />
            <FieldHelp
              ar="الصورة التي تظهر عند مشاركة الصفحات الإنجليزية."
              en="Image shown when English pages are shared."
            />
          </label>
          <datalist id="settings-image-paths">
            <option value="/brand/3d/hero-phone.webp" />
            <option value="/brand/3d/custom-design.webp" />
            <option value="/brand/3d/ads-growth.webp" />
            <option value="/brand/3d/security-shield.webp" />
          </datalist>
        </div>
        {!r2Configured ? (
          <p className="admin-muted">
            تخزين الصور عبر R2 غير مهيأ؛ اختر مسارًا محليًا من القائمة أو أدخل
            مسار /brand/ موجودًا.
          </p>
        ) : null}
      </section>

      <section className="admin-card admin-form">
        <h2>إعدادات المالك</h2>
        <div className="admin-inline">
          <label className="admin-field">
            نص زر التواصل بالعربية
            <input
              value={settings.primaryCtaText}
              onChange={(event) => update("primaryCtaText", event.target.value)}
            />
            <FieldHelp
              ar="النص الظاهر على زر التواصل الرئيسي بالعربية."
              en="Label on the primary contact button in Arabic."
            />
          </label>
          <label className="admin-field">
            Primary CTA label
            <input
              dir="ltr"
              value={settings.primaryCtaTextEn}
              onChange={(event) =>
                update("primaryCtaTextEn", event.target.value)
              }
            />
            <FieldHelp
              ar="النص الظاهر على زر التواصل الرئيسي بالإنجليزية."
              en="Label on the primary contact button in English."
            />
          </label>
        </div>
        <label className="admin-field">
          رقم إجازة التجارة الإلكترونية
          <input
            value={settings.ecommerceLicenseNumber}
            onChange={(event) =>
              update("ecommerceLicenseNumber", event.target.value)
            }
          />
          <FieldHelp
            ar="يظهر في معلومات الامتثال أسفل الموقع."
            en="Shown in the site's footer compliance information."
          />
        </label>
        <label className="admin-field">
          Meta Pixel ID
          <input
            dir="ltr"
            value={settings.metaPixelId ?? ""}
            onChange={(event) =>
              update("metaPixelId", event.target.value || null)
            }
          />
          <FieldHelp
            ar="يُستخدم لتتبع التحويلات ولا يظهر للزوار."
            en="Used for conversion tracking; not displayed to visitors."
          />
        </label>
        <label className="admin-field">
          بريد تنبيهات الطلبات / Lead alert email
          <input
            dir="ltr"
            type="email"
            value={settings.leadAlertEmail}
            onChange={(event) =>
              update("leadAlertEmail", event.target.value)
            }
          />
          <FieldHelp
            ar="يستقبل إشعارًا بالبريد عند وصول طلب عرض سعر جديد؛ اتركه فارغًا لإيقاف التنبيهات."
            en="Receives an email when a new quote request arrives; leave blank to disable alerts."
          />
        </label>
        <div className="admin-row-actions">
          <button
            className="admin-button admin-button-secondary"
            disabled={testingAlert || !settings.leadAlertEmail}
            onClick={sendTestAlert}
            type="button"
          >
            {testingAlert
              ? "جارٍ الإرسال…"
              : "إرسال رسالة اختبار / Send test alert"}
          </button>
          {alertTestMessage ? (
            <p className="admin-muted" role="status">
              {alertTestMessage}
            </p>
          ) : null}
        </div>
        <label className="admin-checkbox admin-maintenance-toggle">
          <input
            checked={settings.maintenanceMode}
            onChange={(event) =>
              update("maintenanceMode", event.target.checked)
            }
            type="checkbox"
          />
          تفعيل شاشة الصيانة «قريبًا / Coming soon» للزوار
          <FieldHelp
            ar="يخفي صفحات الموقع عن الزوار ويُبقي لوحة الإدارة متاحة."
            en="Shows a coming-soon screen to visitors while keeping admin available."
          />
        </label>
        <p className="admin-muted">
          لوحة الإدارة تبقى متاحة أثناء الصيانة. يظهر الإشعار بالعربية أو
          الإنجليزية حسب اللغة.
        </p>
      </section>

      <div className="admin-row-actions">
        <button className="admin-button" disabled={saving} type="submit">
          {saving ? "جارٍ الحفظ…" : "حفظ الإعدادات"}
        </button>
      </div>
    </form>
  );
}
