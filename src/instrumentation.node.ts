export async function registerNode() {
  const missing = ["DATABASE_URL", "SESSION_SECRET"].filter(
    (name) => !process.env[name]?.trim(),
  );
  if (missing.length) {
    throw new Error(
      `Missing required server environment variables: ${missing.join(", ")}`,
    );
  }

  const smtpKeys = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASS",
    "SMTP_FROM",
  ];
  if (smtpKeys.some((name) => !process.env[name]?.trim())) {
    console.warn(
      "Optional SMTP configuration is incomplete; lead email alerts may be unavailable.",
    );
  }

  const r2Keys = [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET",
    "R2_PUBLIC_URL",
  ];
  if (r2Keys.some((name) => !process.env[name]?.trim())) {
    console.warn(
      "Optional Cloudflare R2 is not fully configured; the media fallback remains active.",
    );
  }

  if (!process.env.META_PIXEL_ACCESS_TOKEN?.trim()) {
    console.warn(
      "Optional Meta Conversions API is not configured; consent-gated browser Pixel events remain available when enabled.",
    );
  }

  if (process.env.NODE_ENV !== "test") {
    const { backfillLegacyLegalContent } =
      await import("@/lib/legal-content-seed");
    await backfillLegacyLegalContent();

    const { startDailyMaintenanceScheduler } =
      await import("@/lib/maintenance/scheduler");
    startDailyMaintenanceScheduler();
  }
}
