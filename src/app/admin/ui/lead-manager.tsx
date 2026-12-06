"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FieldHelp } from "./field-help";

type Lead = {
  id: number;
  name: string;
  phone: string;
  businessType: string;
  productsCount: number;
  currentChannel: string;
  desiredDate: string | null;
  planSlug: string | null;
  estimatedTotalIqd: number | null;
  sourcePage: string | null;
  status: "new" | "contacted" | "quoted" | "won" | "lost";
  notes: string | null;
  createdAt: string;
};

const statusLabels: Record<Lead["status"], string> = {
  new: "جديد",
  contacted: "تم التواصل",
  quoted: "تم إرسال عرض",
  won: "تم الاتفاق",
  lost: "مغلق",
};

export default function LeadManager({ isOwner }: { isOwner: boolean }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadLeads = useCallback(async () => {
    const response = await fetch("/api/admin/leads", { cache: "no-store" });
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
    const normalizedSearch = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== "all" && lead.status !== statusFilter) return false;
      if (!normalizedSearch) return true;
      return [
        lead.name,
        lead.phone,
        lead.businessType,
        lead.currentChannel,
        lead.planSlug ?? "",
        lead.sourcePage ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [leads, search, statusFilter]);

  function updateLead(id: number, patch: Partial<Lead>) {
    setLeads((current) =>
      current.map((lead) => (lead.id === id ? { ...lead, ...patch } : lead)),
    );
    setMessage("");
  }

  async function saveLead(lead: Lead) {
    setSavingId(lead.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          status: lead.status,
          notes: lead.notes ?? "",
        }),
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

  async function deleteLead(lead: Lead) {
    if (
      !window.confirm(
        `حذف طلب ${lead.name} نهائيًا؟ لا يمكن استعادته بعد الحذف.`,
      )
    ) {
      return;
    }
    setDeletingId(lead.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/leads/${lead.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر حذف الطلب.");
        return;
      }
      setLeads((current) => current.filter((item) => item.id !== lead.id));
      setMessage(`تم حذف الطلب #${lead.id}.`);
    } catch {
      setError("تعذّر حذف الطلب.");
    } finally {
      setDeletingId(null);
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
            <button
              className="admin-button admin-button-secondary"
              onClick={() => {
                const link = document.createElement("a");
                link.href = "/api/admin/leads/export";
                link.download = "bytex-leads.csv";
                document.body.append(link);
                link.click();
                link.remove();
              }}
              type="button"
            >
              تنزيل CSV / Export CSV
            </button>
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
              ar="يبحث في اسم العميل ورقم الهاتف والصفحة المصدر."
              en="Searches customer name, phone number, and source page."
            />
          </label>
          <label className="admin-field">
            الحالة
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">كل الحالات</option>
              {Object.entries(statusLabels).map(([status, label]) => (
                <option key={status} value={status}>
                  {label}
                </option>
              ))}
            </select>
            <FieldHelp
              ar="يصفّي الطلبات حسب حالتها الحالية."
              en="Filters requests by their current status."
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
            const digits = lead.phone.replace(/\D/g, "");
            const whatsappNumber = digits.startsWith("0")
              ? `964${digits.slice(1)}`
              : digits;
            return (
              <article className="admin-card admin-lead-card" key={lead.id}>
                <header className="admin-lead-header">
                  <div>
                    <h2>{lead.name}</h2>
                    <p className="admin-muted" dir="ltr">
                      {lead.phone} · {lead.businessType}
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
                    <dt>عدد المنتجات</dt>
                    <dd dir="ltr">{String(lead.productsCount)}</dd>
                  </div>
                  <div>
                    <dt>القناة الحالية</dt>
                    <dd>{lead.currentChannel || "غير محددة"}</dd>
                  </div>
                  <div>
                    <dt>الباقة</dt>
                    <dd dir="ltr">{lead.planSlug || "غير محددة"}</dd>
                  </div>
                  <div>
                    <dt>المجموع التقديري</dt>
                    <dd dir="ltr">
                      {lead.estimatedTotalIqd === null
                        ? "غير محدد"
                        : `${new Intl.NumberFormat("en-US").format(lead.estimatedTotalIqd)} د.ع`}
                    </dd>
                  </div>
                  <div>
                    <dt>تاريخ الإطلاق المطلوب</dt>
                    <dd dir="ltr">{lead.desiredDate || "غير محدد"}</dd>
                  </div>
                  <div>
                    <dt>الصفحة</dt>
                    <dd dir="ltr">{lead.sourcePage || "غير معروفة"}</dd>
                  </div>
                </dl>
                <div className="admin-inline">
                  <label className="admin-field">
                    الحالة
                    <select
                      value={lead.status}
                      onChange={(event) =>
                        updateLead(lead.id, {
                          status: event.target.value as Lead["status"],
                        })
                      }
                    >
                      {Object.entries(statusLabels).map(([status, label]) => (
                        <option key={status} value={status}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <FieldHelp
                      ar="حالة متابعة داخلية؛ لا تظهر للعميل."
                      en="Internal follow-up status; not shown to the customer."
                    />
                  </label>
                  <a
                    className="admin-button admin-button-secondary"
                    href={`https://wa.me/${whatsappNumber}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-disabled={!digits}
                    onClick={(event) => {
                      if (!whatsappNumber) event.preventDefault();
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
                    value={lead.notes ?? ""}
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
                    disabled={savingId === lead.id || deletingId === lead.id}
                    onClick={() => saveLead(lead)}
                    type="button"
                  >
                    {savingId === lead.id ? "جارٍ الحفظ…" : "حفظ التحديث"}
                  </button>
                  {isOwner ? (
                    <button
                      className="admin-button admin-button-danger"
                      disabled={
                        savingId === lead.id || deletingId === lead.id
                      }
                      onClick={() => deleteLead(lead)}
                      type="button"
                    >
                      {deletingId === lead.id ? "جارٍ الحذف…" : "حذف بيانات الطلب"}
                    </button>
                  ) : null}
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
