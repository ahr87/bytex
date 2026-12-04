"use client";

import { useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { FieldHelp } from "./field-help";

export default function TwoFactorSetup() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [totpUri, setTotpUri] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [savedCodes, setSavedCodes] = useState(false);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.twoFactor.enable({
        password,
        method: "totp",
      });
      if (result.error || result.data?.method !== "totp") {
        setError("تعذّر بدء الإعداد. تحقق من كلمة المرور وحاول مرة أخرى.");
        return;
      }
      setTotpUri(result.data.totpURI);
      setBackupCodes(result.data.backupCodes);
    } catch {
      setError("تعذّر بدء الإعداد. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!savedCodes) {
      setError("احفظ رموز الاسترداد قبل إكمال الإعداد.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await authClient.twoFactor.verifyTotp({ code });
      if (result.error) {
        setError("الرمز غير صحيح. تحقق من تطبيق المصادقة وحاول مرة أخرى.");
        return;
      }
      setVerified(true);
    } catch {
      setError("تعذّر التحقق من الرمز. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  async function copyCodes() {
    try {
      await navigator.clipboard.writeText(backupCodes.join("\n"));
      setSavedCodes(true);
      setError("");
    } catch {
      setError("انسخ الرموز يدويًا، ثم أكد حفظها للمتابعة.");
    }
  }

  if (!totpUri) {
    return (
      <form className="admin-form" onSubmit={startSetup}>
        <label className="admin-field">
          أكد كلمة المرور للمتابعة
          <input
            autoComplete="current-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <FieldHelp
            ar="تأكيد هوية الحساب قبل إعداد تطبيق المصادقة."
            en="Confirms your account before setting up the authenticator app."
          />
        </label>
        {error ? (
          <p className="admin-error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="admin-button" disabled={busy} type="submit">
          {busy ? "جارٍ التحضير…" : "إنشاء إعداد المصادقة"}
        </button>
      </form>
    );
  }

  return (
    <div className="admin-form">
      {!verified ? (
        <>
          <div className="admin-qr">
            <QRCodeSVG value={totpUri} size={210} level="M" />
            <p className="admin-muted">
              امسح الرمز بتطبيق المصادقة. إذا لم يعمل، افتح بيانات الرمز يدويًا
              داخل التطبيق.
            </p>
          </div>
          <div>
            <h2>رموز الاسترداد</h2>
            <p className="admin-muted">
              تظهر هذه الرموز مرة واحدة فقط. خزّنها في مكان آمن؛ كل رمز يُستخدم
              مرة واحدة.
            </p>
            <ul className="admin-code-list" aria-label="رموز الاسترداد">
              {backupCodes.map((backupCode) => (
                <li key={backupCode}>
                  <code>{backupCode}</code>
                </li>
              ))}
            </ul>
            <button
              className="admin-button admin-button-secondary"
              onClick={copyCodes}
              type="button"
            >
              نسخ رموز الاسترداد
            </button>
            <label className="admin-checkbox" style={{ marginTop: 14 }}>
              <input
                checked={savedCodes}
                onChange={(event) => setSavedCodes(event.target.checked)}
                type="checkbox"
              />
              حفظت الرموز في مكان آمن
              <FieldHelp
                ar="يجب حفظ هذه الرموز قبل تفعيل التحقق بخطوتين."
                en="Save these codes before enabling two-factor authentication."
              />
            </label>
          </div>
          <form className="admin-form" onSubmit={verifyCode}>
            <label className="admin-field">
              أدخل الرمز الحالي من تطبيق المصادقة
              <input
                autoComplete="one-time-code"
                dir="ltr"
                inputMode="numeric"
                maxLength={6}
                pattern="[0-9]{6}"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                required
              />
              <FieldHelp
                ar="أدخل الرمز الحالي لإكمال إعداد التحقق بخطوتين."
                en="Enter the current code to finish two-factor setup."
              />
            </label>
            {error ? (
              <p className="admin-error" role="alert">
                {error}
              </p>
            ) : null}
            <button className="admin-button" disabled={busy} type="submit">
              {busy ? "جارٍ التحقق…" : "تأكيد التحقق"}
            </button>
          </form>
        </>
      ) : (
        <>
          <p className="admin-notice" role="status">
            تم تفعيل التحقق بخطوتين. لا يمكن الدخول إلى لوحة الإدارة بدونه.
          </p>
          <button
            className="admin-button"
            onClick={() => {
              router.replace("/admin");
              router.refresh();
            }}
            type="button"
          >
            متابعة إلى لوحة الإدارة
          </button>
        </>
      )}
    </div>
  );
}
