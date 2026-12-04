"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FieldHelp } from "./field-help";

type AssetUsage = {
  kind: string;
  id: string;
  label: string;
  locale?: string;
};

type Asset = {
  id: number | string;
  url: string;
  altAr: string;
  altEn: string;
  mime: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  createdAt: string | null;
  managed: boolean;
  usage: AssetUsage[];
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${String(bytes)} B`;
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(bytes / 1024)} KB`;
}

export default function MediaManager({
  r2Configured: initialR2Configured,
}: {
  r2Configured: boolean;
}) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [r2Configured, setR2Configured] = useState(initialR2Configured);
  const [file, setFile] = useState<File | null>(null);
  const [altAr, setAltAr] = useState("");
  const [altEn, setAltEn] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [savingAltId, setSavingAltId] = useState<number | null>(null);
  const [altEdits, setAltEdits] = useState<
    Record<number, { altAr: string; altEn: string }>
  >({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadAssets = useCallback(async () => {
    const response = await fetch("/api/admin/media", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذّر تحميل الصور.");
    setAssets(data.assets);
    setR2Configured(data.r2Configured);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadAssets().catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "تعذّر تحميل الصور.");
        setLoading(false);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAssets]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !r2Configured) return;
    const formElement = event.currentTarget;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("altAr", altAr);
      form.set("altEn", altEn);
      const response = await fetch("/api/admin/media", {
        method: "POST",
        body: form,
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر رفع الصورة.");
        return;
      }
      setFile(null);
      setAltAr("");
      setAltEn("");
      formElement.reset();
      setMessage("تم تحويل الصورة إلى WebP ورفعها.");
      await loadAssets();
    } catch {
      setError("تعذّر رفع الصورة.");
    } finally {
      setBusy(false);
    }
  }

  function editAlt(asset: Asset, key: "altAr" | "altEn", value: string) {
    const assetId = typeof asset.id === "number" ? asset.id : null;
    if (assetId === null) return;
    setAltEdits((current) => ({
      ...current,
      [assetId]: {
        altAr: current[assetId]?.altAr ?? asset.altAr,
        altEn: current[assetId]?.altEn ?? asset.altEn,
        [key]: value,
      },
    }));
  }

  async function saveAlt(asset: Asset) {
    if (typeof asset.id !== "number") return;
    const values = altEdits[asset.id] ?? {
      altAr: asset.altAr,
      altEn: asset.altEn,
    };
    setSavingAltId(asset.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/media/${asset.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر حفظ النص البديل.");
        return;
      }
      setAltEdits((current) => {
        const next = { ...current };
        delete next[asset.id as number];
        return next;
      });
      setMessage("تم حفظ النص البديل باللغتين.");
      await loadAssets();
    } catch {
      setError("تعذّر حفظ النص البديل.");
    } finally {
      setSavingAltId(null);
    }
  }

  async function removeAsset(asset: Asset) {
    if (typeof asset.id !== "number" || asset.usage.length) return;
    if (!window.confirm("سيتم حذف الصورة من تخزين R2 نهائيًا. متابعة؟")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/media/${asset.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        const uses = Array.isArray(data.usage)
          ? ` مستخدمة في: ${(data.usage as AssetUsage[])
              .map((item) => item.label)
              .join("، ")}.`
          : "";
        setError((data.message || "تعذّر حذف الصورة.") + uses);
        return;
      }
      await loadAssets();
      setMessage("تم حذف الصورة.");
    } catch {
      setError("تعذّر حذف الصورة.");
    } finally {
      setBusy(false);
    }
  }

  async function copyPath(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setMessage(`تم نسخ المسار: ${url}`);
    } catch {
      setMessage("حدّد مسار الصورة وانسخه يدويًا.");
    }
  }

  if (loading) return <p className="admin-muted">جارٍ تحميل مكتبة الصور…</p>;

  return (
    <div className="admin-form">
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
        <h2>رفع صورة</h2>
        {!r2Configured ? (
          <div className="admin-notice">
            تخزين R2 غير مهيأ، لذلك الرفع معطل. يمكنك اختيار ونسخ مسارات الصور
            المحلية الحالية من المكتبة أدناه. عند إعداد متغيرات R2 سيعمل الرفع
            بتحويل الصور إلى WebP، بحد أقصى 5 MB، مع نص بديل عربي وإنجليزي.
          </div>
        ) : null}
        <form className="admin-form" onSubmit={upload}>
          <label className="admin-field">
            ملف صورة (JPEG أو PNG أو WebP، حتى 5 MB)
            <input
              accept="image/jpeg,image/png,image/webp"
              disabled={!r2Configured || busy}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              required
              type="file"
            />
            <FieldHelp
              ar="الصورة التي ستظهر في المحتوى؛ تُحوّل إلى WebP عند الرفع."
              en="Image used in site content; converted to WebP during upload."
            />
          </label>
          <div className="admin-inline">
            <label className="admin-field">
              النص البديل بالعربية
              <input
                disabled={!r2Configured || busy}
                maxLength={500}
                required
                value={altAr}
                onChange={(event) => setAltAr(event.target.value)}
              />
              <FieldHelp
                ar="وصف لقارئات الشاشة ومحركات البحث عند عرض الصورة بالعربية."
                en="Description for screen readers and search engines on Arabic pages."
              />
            </label>
            <label className="admin-field">
              Alternative text in English
              <input
                dir="ltr"
                disabled={!r2Configured || busy}
                maxLength={500}
                required
                value={altEn}
                onChange={(event) => setAltEn(event.target.value)}
              />
              <FieldHelp
                ar="وصف لقارئات الشاشة ومحركات البحث عند عرض الصورة بالإنجليزية."
                en="Description for screen readers and search engines on English pages."
              />
            </label>
          </div>
          {r2Configured ? (
            <button
              className="admin-button"
              disabled={busy || !file}
              type="submit"
            >
              {busy ? "جارٍ الرفع…" : "تحويل ورفع"}
            </button>
          ) : null}
        </form>
      </section>

      <section className="admin-card admin-form">
        <div className="admin-collection-heading">
          <div>
            <h2>الصور المتاحة</h2>
            <p className="admin-muted">
              {String(assets.length)} صورة؛ تعرض المكتبة أماكن استخدام كل صورة.
              الصور المحلية للقراءة والاختيار فقط.
            </p>
          </div>
          <button
            className="admin-button admin-button-secondary"
            onClick={() =>
              loadAssets().catch(() => setError("تعذّر تحديث المكتبة."))
            }
            type="button"
          >
            تحديث
          </button>
        </div>
        {assets.length ? (
          <div className="admin-media-grid">
            {assets.map((asset) => {
              const altValues =
                typeof asset.id === "number"
                  ? (altEdits[asset.id] ?? {
                      altAr: asset.altAr,
                      altEn: asset.altEn,
                    })
                  : null;
              return (
                <article className="admin-media-card" key={asset.id}>
                  <div className="admin-media-preview">
                    {/* R2 hosts are configurable, so the admin preview uses the original URL. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset.url}
                      alt={asset.altAr || ""}
                      loading="lazy"
                    />
                  </div>
                  <div className="admin-form">
                    <label className="admin-field">
                      مسار الصورة
                      <input
                        className="admin-media-path"
                        dir="ltr"
                        readOnly
                        value={asset.url}
                        onFocus={(event) => event.currentTarget.select()}
                      />
                      <FieldHelp
                        ar="انسخ المسار إلى حقل الصورة في محرر الصفحة أو الباقة."
                        en="Copy this path into an image field in the page or plan editor."
                      />
                    </label>
                    <div className="admin-media-meta">
                      <span>
                        {asset.managed ? "مخزنة في المكتبة" : "ملف محلي"}
                      </span>
                      <span>{formatSize(asset.sizeBytes)}</span>
                      {asset.width && asset.height ? (
                        <span dir="ltr">
                          {String(asset.width)} × {String(asset.height)}
                        </span>
                      ) : null}
                    </div>
                    <p className="admin-muted">
                      مستخدمة في {String(asset.usage.length)} موضع
                    </p>
                    <button
                      className="admin-button admin-button-secondary admin-small-button"
                      onClick={() => copyPath(asset.url)}
                      type="button"
                    >
                      نسخ المسار
                    </button>
                    {asset.usage.length ? (
                      <ul className="admin-media-usage">
                        {asset.usage.map((use) => (
                          <li key={`${use.kind}-${use.id}`}>
                            {use.label}
                            {use.locale ? ` · ${use.locale}` : ""}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {asset.managed && altValues ? (
                      <>
                        <label className="admin-field">
                          النص البديل بالعربية
                          <input
                            maxLength={500}
                            value={altValues.altAr}
                            onChange={(event) =>
                              editAlt(asset, "altAr", event.target.value)
                            }
                          />
                          <FieldHelp
                            ar="يستخدم كوصف للصورة في الصفحات العربية وقارئات الشاشة."
                            en="Used as the image description on Arabic pages and screen readers."
                          />
                        </label>
                        <label className="admin-field">
                          Alternative text in English
                          <input
                            dir="ltr"
                            maxLength={500}
                            value={altValues.altEn}
                            onChange={(event) =>
                              editAlt(asset, "altEn", event.target.value)
                            }
                          />
                          <FieldHelp
                            ar="يستخدم كوصف للصورة في الصفحات الإنجليزية وقارئات الشاشة."
                            en="Used as the image description on English pages and screen readers."
                          />
                        </label>
                        <div className="admin-row-actions">
                          <button
                            className="admin-button admin-button-secondary admin-small-button"
                            disabled={savingAltId === asset.id}
                            onClick={() => saveAlt(asset)}
                            type="button"
                          >
                            {savingAltId === asset.id
                              ? "جارٍ الحفظ…"
                              : "حفظ النص البديل"}
                          </button>
                          <button
                            className="admin-button admin-button-danger admin-small-button"
                            disabled={busy || Boolean(asset.usage.length)}
                            onClick={() => removeAsset(asset)}
                            type="button"
                          >
                            حذف الصورة
                          </button>
                        </div>
                      </>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="admin-muted">لم تُعثر على صور محلية أو مرفوعة.</p>
        )}
      </section>
    </div>
  );
}
