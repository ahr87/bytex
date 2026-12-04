"use client";

import { useCallback, useEffect, useState } from "react";
import { FieldHelp } from "./field-help";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "owner" | "editor";
  twoFactorEnabled: boolean;
  createdAt: string;
};

type AdminInvite = {
  id: number;
  email: string;
  expiresAt: string;
  consumedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  expired: boolean;
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [invites, setInvites] = useState<AdminInvite[]>([]);
  const [email, setEmail] = useState("");
  const [createdLink, setCreatedLink] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    const [usersResponse, invitesResponse] = await Promise.all([
      fetch("/api/admin/users", { cache: "no-store" }),
      fetch("/api/admin/invites", { cache: "no-store" }),
    ]);
    if (!usersResponse.ok || !invitesResponse.ok) {
      throw new Error("تعذّر تحميل المستخدمين والدعوات.");
    }
    const [usersData, invitesData] = await Promise.all([
      usersResponse.json(),
      invitesResponse.json(),
    ]);
    setUsers(usersData.users);
    setInvites(invitesData.invites);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadData().catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "تعذّر تحميل المستخدمين والدعوات.",
        );
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  async function createInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setCreatedLink("");
    try {
      const response = await fetch("/api/admin/invites", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "تعذّر إنشاء الدعوة.");
        return;
      }
      setCreatedLink(`${window.location.origin}${data.invite.link}`);
      setMessage("الرابط جاهز. انسخه وأرسله يدويًا؛ لن يُرسل بريد إلكتروني.");
      setEmail("");
      await loadData();
    } catch {
      setError("تعذّر إنشاء الدعوة.");
    } finally {
      setBusy(false);
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(createdLink);
      setMessage("تم نسخ الرابط. أرسله يدويًا إلى المحرر.");
    } catch {
      setMessage("حدد الرابط وانسخه يدويًا.");
    }
  }

  async function updateRole(user: AdminUser) {
    const nextRole = user.role === "owner" ? "editor" : "owner";
    const confirmed = window.confirm(
      `هل تريد تغيير دور ${user.name} إلى ${nextRole === "owner" ? "مالك" : "محرر"}؟`,
    );
    if (!confirmed) return;

    setError("");
    const response = await fetch(
      `/api/admin/users/${encodeURIComponent(user.id)}`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      },
    );
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.message || "تعذّر تحديث الصلاحية.");
      return;
    }
    await loadData();
  }

  async function removeUser(user: AdminUser) {
    if (
      !window.confirm(
        `سيتم حذف حساب ${user.name} وإلغاء جلساته. هل تريد المتابعة؟`,
      )
    ) {
      return;
    }
    setError("");
    const response = await fetch(
      `/api/admin/users/${encodeURIComponent(user.id)}`,
      {
        method: "DELETE",
      },
    );
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.message || "تعذّر حذف الحساب.");
      return;
    }
    await loadData();
  }

  async function revokeInvite(invite: AdminInvite) {
    if (!window.confirm(`إلغاء الدعوة المرسلة إلى ${invite.email}؟`)) return;
    setError("");
    const response = await fetch(`/api/admin/invites/${invite.id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.message || "تعذّر إلغاء الدعوة.");
      return;
    }
    await loadData();
  }

  return (
    <div className="admin-form">
      <section className="admin-card">
        <h2>دعوة محرر</h2>
        <p className="admin-muted">
          رابط لمرة واحدة، صالح لمدة 48 ساعة. انسخه وأرسله يدويًا؛ لا يوجد إرسال
          بريد إلكتروني.
        </p>
        <form className="admin-inline" onSubmit={createInvite}>
          <label className="admin-field">
            بريد المحرر
            <input
              autoComplete="email"
              dir="ltr"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <FieldHelp
              ar="يربط الدعوة بحساب المحرر؛ يجب استخدام هذا البريد عند التسجيل."
              en="Binds the invite to the editor account; use this email at signup."
            />
          </label>
          <button className="admin-button" disabled={busy} type="submit">
            {busy ? "جارٍ إنشاء الرابط…" : "إنشاء رابط الدعوة"}
          </button>
        </form>
        {createdLink ? (
          <div className="admin-form" style={{ marginTop: 16 }}>
            <label className="admin-field">
              رابط الدعوة — يظهر لك الآن فقط
              <input
                dir="ltr"
                readOnly
                value={createdLink}
                onFocus={(event) => event.currentTarget.select()}
              />
              <FieldHelp
                ar="انسخ الرابط وأرسله يدويًا؛ يعمل مرة واحدة وينتهي بعد 48 ساعة."
                en="Copy and send manually; it works once and expires after 48 hours."
              />
            </label>
            <button
              className="admin-button admin-button-secondary"
              onClick={copyInvite}
              type="button"
            >
              نسخ الرابط
            </button>
          </div>
        ) : null}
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
        <h2>حسابات الإدارة</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>الاسم والبريد</th>
                <th>الدور</th>
                <th>التحقق الثنائي</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <strong>{user.name}</strong>
                    <br />
                    <span className="admin-muted" dir="ltr">
                      {user.email}
                    </span>
                  </td>
                  <td>{user.role === "owner" ? "مالك" : "محرر"}</td>
                  <td>{user.twoFactorEnabled ? "مفعّل" : "غير مفعّل"}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        className="admin-button admin-button-secondary admin-small-button"
                        onClick={() => updateRole(user)}
                        type="button"
                      >
                        {user.role === "owner" ? "جعله محررًا" : "ترقيته لمالك"}
                      </button>
                      <button
                        className="admin-button admin-button-danger admin-small-button"
                        onClick={() => removeUser(user)}
                        type="button"
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 ? (
                <tr>
                  <td colSpan={4}>لا توجد حسابات إدارة.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-card">
        <h2>روابط الدعوة</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>البريد</th>
                <th>تاريخ الانتهاء</th>
                <th>الحالة</th>
                <th>الإجراء</th>
              </tr>
            </thead>
            <tbody>
              {invites.map((invite) => {
                const status = invite.consumedAt
                  ? "مستخدمة"
                  : invite.revokedAt
                    ? "ملغاة"
                    : invite.expired
                      ? "منتهية"
                      : "بانتظار الاستخدام";
                return (
                  <tr key={invite.id}>
                    <td dir="ltr">{invite.email}</td>
                    <td dir="ltr">{formatDate(invite.expiresAt)}</td>
                    <td>{status}</td>
                    <td>
                      {!invite.consumedAt &&
                      !invite.revokedAt &&
                      !invite.expired ? (
                        <button
                          className="admin-button admin-button-secondary admin-small-button"
                          onClick={() => revokeInvite(invite)}
                          type="button"
                        >
                          إلغاء الرابط
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
              {invites.length === 0 ? (
                <tr>
                  <td colSpan={4}>لا توجد دعوات سابقة.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
