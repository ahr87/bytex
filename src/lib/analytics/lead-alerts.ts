import "server-only";

import nodemailer, { type SendMailOptions, type Transporter } from "nodemailer";

export type LeadAlert = {
  name: string;
  phone: string;
  plan: string;
  locale: "ar" | "en";
  source: string;
  utm: Record<string, string> | null;
  createdAt: Date;
};

type SmtpConfiguration = {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
};

type MailTransport = Pick<Transporter, "sendMail">;

function getSmtpConfiguration(
  env: NodeJS.ProcessEnv = process.env,
): SmtpConfiguration | null {
  const host = env.SMTP_HOST?.trim();
  const port = Number(env.SMTP_PORT);
  const user = env.SMTP_USER?.trim();
  const pass = env.SMTP_PASS;
  const from = env.SMTP_FROM?.trim();
  if (
    !host ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !user ||
    !pass ||
    !from
  ) {
    return null;
  }
  return { host, port, user, pass, from };
}

export function isValidAlertRecipient(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.trim());
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/gu, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

function safeSubjectValue(value: string) {
  return value
    .replace(/[\r\n\u0000-\u001f\u007f]+/gu, " ")
    .trim()
    .slice(0, 120);
}

function formatSubmittedAt(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Baghdad",
  }).format(value);
}

function getAdminLeadsUrl() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://bytexiq.com";
  const origin = new URL(base).origin;
  return new URL("/admin/leads", origin).toString();
}

function plainText(value: string) {
  return value.replace(/[\r\n\u0000-\u001f\u007f]+/gu, " ").trim();
}

export function buildLeadAlertMessage(
  lead: LeadAlert,
  from: string,
  recipient: string,
): SendMailOptions {
  const values = {
    name: escapeHtml(plainText(lead.name)),
    phone: escapeHtml(plainText(lead.phone)),
    plan: escapeHtml(plainText(lead.plan || "—")),
    locale: lead.locale === "en" ? "English" : "العربية",
    source: escapeHtml(plainText(lead.source || "direct")),
    utm: lead.utm
      ? Object.entries(lead.utm)
          .map(([key, value]) => `${plainText(key)}: ${plainText(value)}`)
          .join(" · ")
      : "—",
    submittedAt: formatSubmittedAt(lead.createdAt),
  };
  const safeUtm = escapeHtml(values.utm);
  const adminUrl = getAdminLeadsUrl();
  const adminUrlHtml = escapeHtml(adminUrl);
  const subjectName = safeSubjectValue(plainText(lead.name)) || "عميل";

  return {
    from,
    to: recipient,
    subject: `طلب جديد — BYTEX: ${subjectName}`,
    text: [
      `الاسم: ${plainText(lead.name)}`,
      `الهاتف: ${plainText(lead.phone)}`,
      `الباقة: ${plainText(lead.plan || "—")}`,
      `اللغة: ${values.locale}`,
      `المصدر: ${plainText(lead.source || "direct")}`,
      `UTM: ${plainText(values.utm)}`,
      `وقت الإرسال: ${values.submittedAt} (Asia/Baghdad)`,
      `إدارة الطلبات: ${adminUrl}`,
    ].join("\n"),
    html: `<div dir="rtl" lang="ar" style="font-family:Arial,sans-serif;line-height:1.8;color:#10233a"><h2>طلب جديد — BYTEX</h2><p><strong>الاسم:</strong> ${values.name}</p><p><strong>الهاتف:</strong> ${values.phone}</p><p><strong>الباقة:</strong> ${values.plan}</p><p><strong>اللغة:</strong> ${escapeHtml(values.locale)}</p><p><strong>المصدر:</strong> ${values.source}</p><p><strong>UTM:</strong> ${safeUtm}</p><p><strong>وقت الإرسال:</strong> ${escapeHtml(values.submittedAt)} (Asia/Baghdad)</p><p><a href="${adminUrlHtml}">فتح الطلبات في لوحة الإدارة</a></p></div>`,
  };
}

export async function sendLeadAlert(
  lead: LeadAlert,
  recipient: string,
  options?: {
    env?: NodeJS.ProcessEnv;
    transport?: MailTransport;
  },
) {
  const config = getSmtpConfiguration(options?.env);
  if (!config || !isValidAlertRecipient(recipient)) return "skipped" as const;

  const transport =
    options?.transport ??
    nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: { user: config.user, pass: config.pass },
    });
  await transport.sendMail(buildLeadAlertMessage(lead, config.from, recipient));
  return "sent" as const;
}

export async function sendLeadAlertWithRetry(
  lead: LeadAlert,
  recipient: string,
  options?: {
    env?: NodeJS.ProcessEnv;
    transport?: MailTransport;
  },
) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await sendLeadAlert(lead, recipient, options);
      return result === "sent";
    } catch {
      if (attempt === 1) {
        console.error("Lead alert delivery failed after one retry.");
        return false;
      }
    }
  }
  return false;
}
