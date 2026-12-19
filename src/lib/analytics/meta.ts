import "server-only";

import type { AnalyticsEventName } from "./core";
import { normalizeIraqiPhone } from "./core";
import { hashMetaUserField } from "./server";

const graphApiVersion = "v27.0";

export function isValidMetaPixelId(
  value: string | null | undefined,
): value is string {
  return Boolean(value && /^\d{1,30}$/u.test(value));
}

const metaEvents: Partial<Record<AnalyticsEventName, string>> = {
  page_view: "PageView",
  whatsapp_click: "Contact",
  profit_calculator_used: "ViewContent",
  quote_submitted: "Lead",
  seller_lead_submitted: "Lead",
};

export async function sendMetaConversionsEvent(input: {
  pixelId: string | null | undefined;
  eventName: AnalyticsEventName;
  eventId: string;
  path: string;
  siteOrigin: string;
  visitorHash: string;
  marketingAllowed: boolean;
  clientIpAddress?: string;
  clientUserAgent?: string;
  fbp?: string;
  fbc?: string;
  phone?: string;
}) {
  const token = process.env.META_PIXEL_ACCESS_TOKEN;
  const eventName = metaEvents[input.eventName];
  if (
    !input.marketingAllowed ||
    !token ||
    !eventName ||
    !isValidMetaPixelId(input.pixelId)
  ) {
    return false;
  }

  const userData: Record<string, string | string[]> = {
    external_id: [hashMetaUserField(input.visitorHash)],
  };
  if (eventName === "Lead" && input.phone) {
    const phoneDigits =
      normalizeIraqiPhone(input.phone) ?? input.phone.replace(/\D/gu, "");
    if (phoneDigits) userData.ph = [hashMetaUserField(phoneDigits)];
  }
  if (input.clientIpAddress) {
    userData.client_ip_address = input.clientIpAddress;
  }
  if (input.clientUserAgent) {
    userData.client_user_agent = input.clientUserAgent;
  }
  if (input.fbp) userData.fbp = input.fbp;
  if (input.fbc) userData.fbc = input.fbc;

  const siteOrigin = new URL(input.siteOrigin).origin;
  const sourceUrl = new URL(input.path, siteOrigin);
  if (sourceUrl.origin !== siteOrigin) {
    throw new Error("Meta event URL must be same-origin.");
  }
  const event = {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: input.eventId,
    event_source_url: sourceUrl.toString(),
    action_source: "website",
    user_data: userData,
  };
  const body = new URLSearchParams({
    data: JSON.stringify([event]),
    access_token: token,
  });
  const response = await fetch(
    `https://graph.facebook.com/${graphApiVersion}/${input.pixelId}/events`,
    {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(5_000),
    },
  );
  if (!response.ok)
    throw new Error(`Meta Conversions API returned ${response.status}.`);
  return true;
}
