"use client";

import { startTransition, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { FieldHelp } from "./field-help";

export default function InviteAcceptForm() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const inviteToken = window.location.hash.slice(1);
    if (inviteToken) {
      startTransition(() => setToken(inviteToken));
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("رابط الدعوة غير صالح. اطلب من المالك إنشاء رابط جديد.");
      return;
    }
    setBusy(true);
    try {
      const result = await authClient.signUp.email({
        email,
        name,
        password,
        fetchOptions: {
          headers: { "x-bytex-invite-token": token },
        },
      });
      if (result.error) {
        setError("الدعوة غير صالحة أو منتهية، أو أن البريد لا يطابق الدعوة.");
        return;
      }
      setToken("");
      router.replace("/admin/2fa");
      router.refresh();
    } catch {
      setError("تعذّر تفعيل الدعوة. اطلب رابطًا جديدًا من المالك.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      {!token ? (
        <p className="admin-notice" role="status">
          {error ||
            "افتح رابط الدعوة كاملًا. إذا انتهت صلاحيته، اطلب من المالك رابطًا جديدًا."}
        </p>
      ) : null}
      <label className="admin-field">
        البريد الإلكتروني المدعو
        <input
          autoComplete="email"
          dir="ltr"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <FieldHelp
          ar="يجب أن يطابق البريد الذي أرسل إليه المالك الدعوة."
          en="Must match the email address invited by the owner."
        />
      </label>
      <label className="admin-field">
        الاسم
        <input
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={100}
          required
        />
        <FieldHelp
          ar="يظهر في قائمة حسابات الإدارة."
          en="Shown in the admin account list."
        />
      </label>
      <label className="admin-field">
        كلمة مرور قوية
        <input
          autoComplete="new-password"
          type="password"
          minLength={12}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <FieldHelp
          ar="تُستخدم لتسجيل الدخول إلى لوحة الإدارة."
          en="Used to sign in to the admin panel."
        />
      </label>
      {error && token ? (
        <p className="admin-error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="admin-button" disabled={busy || !token} type="submit">
        {busy ? "جارٍ تفعيل الدعوة…" : "إنشاء الحساب"}
      </button>
    </form>
  );
}
