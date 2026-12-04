"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { FieldHelp } from "./field-help";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState(false);
  const [backupCodeMode, setBackupCodeMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function completeLogin() {
    const result = await authClient.getSession();
    router.replace(
      result.data?.user.twoFactorEnabled ? "/admin" : "/admin/2fa",
    );
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (challenge) {
        const result = backupCodeMode
          ? await authClient.twoFactor.verifyBackupCode({ code })
          : await authClient.twoFactor.verifyTotp({ code });
        if (result.error) {
          setError(
            backupCodeMode
              ? "رمز الاسترداد غير صالح أو سبق استخدامه."
              : "رمز التحقق غير صحيح أو انتهت صلاحيته.",
          );
          return;
        }
        await completeLogin();
        return;
      }

      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        setError("تعذّر تسجيل الدخول. تحقق من البيانات وحاول مرة أخرى.");
        return;
      }
      const signInData = result.data as
        (typeof result.data & { twoFactorRedirect?: boolean }) | null;
      if (signInData?.twoFactorRedirect) {
        setChallenge(true);
        return;
      }
      await completeLogin();
    } catch {
      setError("حدث خطأ أثناء تسجيل الدخول. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      {!challenge ? (
        <>
          <label className="admin-field">
            البريد الإلكتروني
            <input
              autoComplete="username"
              dir="ltr"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <FieldHelp
              ar="يحدد حساب الإدارة الذي تريد الدخول إليه."
              en="Identifies the admin account you want to access."
            />
          </label>
          <label className="admin-field">
            كلمة المرور
            <input
              autoComplete="current-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <FieldHelp
              ar="تُستخدم للتحقق من حساب الإدارة."
              en="Used to verify your admin account."
            />
          </label>
        </>
      ) : (
        <label className="admin-field">
          رمز التحقق من تطبيق المصادقة
          <input
            autoComplete="one-time-code"
            dir="ltr"
            inputMode={backupCodeMode ? "text" : "numeric"}
            maxLength={backupCodeMode ? 24 : 6}
            pattern={backupCodeMode ? undefined : "[0-9]{6}"}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
          />
          <FieldHelp
            ar={
              backupCodeMode
                ? "رمز استرداد يُستخدم مرة واحدة لاستعادة الدخول."
                : "أدخل الرمز الحالي المكوّن من 6 أرقام."
            }
            en={
              backupCodeMode
                ? "One-time recovery code used to restore access."
                : "Enter the current 6-digit code."
            }
          />
          <span className="admin-muted">
            {backupCodeMode
              ? "رمز الاسترداد صالح للاستخدام مرة واحدة."
              : "أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة."}
          </span>
        </label>
      )}
      {error ? (
        <p className="admin-error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="admin-button" disabled={busy} type="submit">
        {busy ? "جارٍ التحقق…" : challenge ? "تحقق وادخل" : "تسجيل الدخول"}
      </button>
      {challenge ? (
        <>
          <button
            className="admin-button admin-button-secondary"
            onClick={() => {
              setBackupCodeMode((value) => !value);
              setCode("");
              setError("");
            }}
            type="button"
          >
            {backupCodeMode ? "استخدام تطبيق المصادقة" : "استخدام رمز استرداد"}
          </button>
          <button
            className="admin-button admin-button-secondary"
            onClick={() => {
              setChallenge(false);
              setBackupCodeMode(false);
              setCode("");
              setError("");
            }}
            type="button"
          >
            العودة
          </button>
        </>
      ) : null}
    </form>
  );
}
