"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FieldHelp } from "./field-help";

type SellerLead = {
  id: number;
  createdAt: string;
  name: string;
  phone: string;
  page: string;
  ordersRange: "under_100" | "100_300" | "300_1000" | "over_1000";
  mainPain:
    | "order_tracking"
    | "returns"
    | "delivery_reconciliation"
    | "inventory"
    | "profit_visibility";
  calculatorSnapshot: {
    inputs: Record<string, number | string | boolean>;
    results: Record<string, number>;
  };
  utmSource: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  status: "new" | "contacted" | "interviewed" | "paid" | "not_interested";
  notes: string;
};

const statuses: Record<SellerLead["status"], string> = {
  new: "جديد",
  contacted: "تم التواصل",
  interviewed: "تمت المقابلة",
  paid: "مشترك",
  not_interested: "غير مهتم",
};

const painLabels: Record<SellerLead["mainPain"], string> = {
  order_tracking: "تسجيل الطلبات",
  returns: "الراجع",
  delivery_reconciliation: "مطابقة فلوس التوصيل",
  inventory: "المخزون",
  profit_visibility: "ما أعرف ربحي",
};

const orderRangeLabels: Record<SellerLead["ordersRange"], string> = {
  under_100: "أقل من 100",
  "100_300": "100–300",
  "300_1000": "300–1,000",
  over_1000: "أكثر من 1,000",
};

function digitsOnly(value: string) {
  return value.replace(/\D/gu, "");
}

function safePageUrl(page: string) {
  try {
    const url = new URL(page);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function SellerLeadManager({
  isOwner,
}: {
  isOwner: boolean;
}) {
  const [leads, setLeads] = useState<SellerLead[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadLeads = useCallback(async () => {
    const response = await fetch("/api/admin/seller-leads", {
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذّر تحميل الطلبات.");
    setLeads(data.leads);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadLeads().catch((cause: unknown) => {
        setError(
          cause instanceof Error ? cause.message : "تعذّر تحميل الطلبات.",
        );
        setLoading(false);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadLeads]);

  const filteredLeads = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== "all" && lead.status !== statusFilter) return false;
      return (
        !normalized ||
        [lead.name, lead.phone, lead.page, lead.utmSource, lead.utmCampaign]
          .join(" ")
          .toLowerCase()
          .includes(normalized)
      );
    });
  }, [leads, search, statusFilter]);

  function updateLead(id: number, patch: Partial<SellerLead>) {
    setLeads((current) =>
      current.map((lead) => (lead.id === id ? { ...lead, ...patch } : lead)),
    );
    setMessage("");
  }

  async function saveLead(lead: SellerLead) {
    setSavingId(lead.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/seller-leads/${lead.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: lead.status, notes: lead.notes }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر حفظ الطلب.");
        return;
      }
      setMessage(`تم حفظ تحديث الطلب #${lead.id}.`);
    } catch {
      setError("تعذّر حفظ الطلب.");
    } finally {
      setSavingId(null);
    }
  }

  if (loading) return <p className="admin-muted">جارٍ تحميل الطلبات…</p>;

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

      <section className="admin-card">
        {isOwner ? (
          <div className="mb-4 flex justify-end">
            <a
              className="admin-button admin-button-secondary"
              href="/api/admin/seller-leads/export"
              download="bytex-seller-leads.csv"
            >
              تنزيل CSV / Export CSV
            </a>
          </div>
        ) : null}
        <div className="admin-inline admin-lead-filters">
          <label className="admin-field">
            البحث
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="الاسم أو الرقم أو الصفحة"
            />
            <FieldHelp
              ar="يبحث في الاسم ورقم واتساب والصفحة ومصدر الحملة."
              en="Searches name, WhatsApp number, page, and campaign source."
            />
          </label>
          <label className="admin-field">
            الحالة
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">كل الحالات</option>
              {Object.entries(statuses).map(([status, label]) => (
                <option key={status} value={status}>
                  {label}
                </option>
              ))}
            </select>
            <FieldHelp
              ar="يصفّي طلبات الحاسبة حسب حالة المتابعة."
              en="Filters calculator leads by follow-up status."
            />
          </label>
          <p className="admin-muted">
            {String(filteredLeads.length)} من {String(leads.length)} طلبًا
          </p>
        </div>
      </section>

      {filteredLeads.length ? (
        <div className="admin-lead-list">
          {filteredLeads.map((lead) => {
            const digits = digitsOnly(lead.phone);
            const pageUrl = safePageUrl(lead.page);
            const result = lead.calculatorSnapshot.results;
            const netProfit = result.netProfitIqd;
            return (
              <article className="admin-card admin-lead-card" key={lead.id}>
                <header className="admin-lead-header">
                  <div>
                    <h2>{lead.name}</h2>
                    <p className="admin-muted" dir="ltr">
                      {lead.phone} · {orderRangeLabels[lead.ordersRange]}
                    </p>
                  </div>
                  <span className="admin-muted" dir="ltr">
                    {new Date(lead.createdAt).toLocaleString("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </header>

                <dl className="admin-lead-details">
                  <div>
                    <dt>الصفحة</dt>
                    <dd dir="auto">
                      {pageUrl ? (
                        <a href={pageUrl} target="_blank" rel="noreferrer">
                          {lead.page}
                        </a>
                      ) : (
                        lead.page
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>أكبر تحدٍ</dt>
                    <dd>{painLabels[lead.mainPain]}</dd>
                  </div>
                  <div>
                    <dt>الربح المحسوب</dt>
                    <dd dir="ltr">
                      {new Intl.NumberFormat("en-US").format(
                        Math.round(netProfit),
                      )}{" "}
                      د.ع
                    </dd>
                  </div>
                  <div>
                    <dt>مصدر الحملة</dt>
                    <dd dir="auto">{lead.utmSource || "غير محدد"}</dd>
                  </div>
                  <div>
                    <dt>اسم الحملة</dt>
                    <dd dir="auto">{lead.utmCampaign || "غير محدد"}</dd>
                  </div>
                  <div>
                    <dt>محتوى الحملة</dt>
                    <dd dir="auto">{lead.utmContent || "غير محدد"}</dd>
                  </div>
                </dl>

                <details className="admin-field">
                  <summary>أرقام الحاسبة وقت إرسال الطلب</summary>
                  <pre className="admin-seller-lead-snapshot" dir="ltr">
                    {JSON.stringify(lead.calculatorSnapshot, null, 2)}
                  </pre>
                </details>

                <div className="admin-inline">
                  <label className="admin-field">
                    الحالة
                    <select
                      value={lead.status}
                      onChange={(event) =>
                        updateLead(lead.id, {
                          status: event.target.value as SellerLead["status"],
                        })
                      }
                    >
                      {Object.entries(statuses).map(([status, label]) => (
                        <option key={status} value={status}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <FieldHelp
                      ar="حالة متابعة داخلية؛ لا تظهر لصاحب الطلب."
                      en="Internal follow-up status; not visible to the lead."
                    />
                  </label>
                  <a
                    className="admin-button admin-button-secondary"
                    href={`https://wa.me/${digits}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-disabled={!digits}
                    onClick={(event) => {
                      if (!digits) event.preventDefault();
                    }}
                  >
                    فتح واتساب
                  </a>
                </div>
                <label className="admin-field">
                  ملاحظات داخلية
                  <textarea
                    rows={3}
                    maxLength={4000}
                    value={lead.notes}
                    onChange={(event) =>
                      updateLead(lead.id, { notes: event.target.value })
                    }
                  />
                  <FieldHelp
                    ar="ملاحظات للفريق فقط؛ لا تظهر للعميل أو الموقع."
                    en="Team-only notes; not shown to the customer or public site."
                  />
                </label>
                <div className="admin-row-actions">
                  <button
                    className="admin-button"
                    disabled={savingId === lead.id}
                    onClick={() => saveLead(lead)}
                    type="button"
                  >
                    {savingId === lead.id ? "جارٍ الحفظ…" : "حفظ التحديث"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="admin-card">
          <p>لا توجد طلبات مطابقة.</p>
        </section>
      )}
    </div>
  );
}
