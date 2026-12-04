"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { FieldHelp } from "./field-help";

export default function OwnerSetupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signUp.email({
        email,
        name,
        password,
        fetchOptions: {
          headers: { "x-bytex-setup-token": setupToken },
        },
      });
      if (result.error) {
        setError(
          "تعذّر إنشاء الحساب. تحقق من البريد ورمز الإعداد، ثم حاول مرة أخرى.",
        );
        return;
      }
      router.replace("/admin/2fa");
      router.refresh();
    } catch {
      setError("تعذّر إنشاء الحساب. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <label className="admin-field">
        البريد الإلكتروني المحدد في OWNER_EMAIL
        <input
          autoComplete="email"
          dir="ltr"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <FieldHelp
          ar="يجب أن يطابق البريد المحدد لحساب المالك في إعدادات التطبيق."
          en="Must match the owner email configured for this app."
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
      <label className="admin-field">
        رمز الإعداد
        <input
          autoComplete="off"
          type="password"
          value={setupToken}
          onChange={(event) => setSetupToken(event.target.value)}
          required
        />
        <FieldHelp
          ar="رمز الإعداد الأولي؛ لا يظهر للزوار ولا يُحفظ في الصفحة."
          en="Initial setup token; never displayed to visitors or stored in the page."
        />
      </label>
      {error ? (
        <p className="admin-error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="admin-button" disabled={busy} type="submit">
        {busy ? "جارٍ الإنشاء…" : "إنشاء الحساب"}
      </button>
    </form>
  );
}
