import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { test } from "node:test";
import {
  analyticsEventNames,
  createDailyVisitorHash,
  isIgnoredAnalyticsRequest,
  normalizeIraqiPhone,
} from "@/lib/analytics/core";
import {
  getAnalyticsRequestContext,
  getMetaRequestData,
  isMetaTrackingAllowed,
} from "@/lib/analytics/server";
import {
  buildMetaFbc,
  readMetaAttributionCookies,
} from "@/lib/analytics/meta-cookies";
import {
  buildLeadAlertMessage,
  sendLeadAlert,
  type LeadAlert,
} from "@/lib/analytics/lead-alerts";
import { sendMetaConversionsEvent } from "@/lib/analytics/meta";

test("daily visitor hashes rotate at Baghdad day boundaries", () => {
  const first = createDailyVisitorHash(
    "203.0.113.5",
    "Mozilla/5.0",
    new Date("2026-12-04T18:00:00.000Z"),
    "unit-test-secret-with-more-than-32-characters",
  );
  const sameDay = createDailyVisitorHash(
    "203.0.113.5",
    "Mozilla/5.0",
    new Date("2026-12-04T20:59:59.000Z"),
    "unit-test-secret-with-more-than-32-characters",
  );
  const nextDay = createDailyVisitorHash(
    "203.0.113.5",
    "Mozilla/5.0",
    new Date("2026-12-04T21:00:00.000Z"),
    "unit-test-secret-with-more-than-32-characters",
  );

  assert.equal(first, sameDay);
  assert.notEqual(first, nextDay);
  assert.match(first, /^[a-f0-9]{64}$/u);
});

test("only the supported first-party event types are accepted", () => {
  assert.deepEqual(analyticsEventNames, [
    "page_view",
    "whatsapp_click",
    "quote_calculator_used",
    "profit_calculator_used",
    "quote_submitted",
    "seller_lead_submitted",
    "cta_click",
    "language_switch",
  ]);
});

test("bots, admin/API paths, and prefetches are ignored", () => {
  const normalHeaders = new Headers();
  assert.equal(
    isIgnoredAnalyticsRequest({
      path: "/",
      userAgent: "Googlebot",
      headers: normalHeaders,
      isAdmin: false,
    }),
    true,
  );
  assert.equal(
    isIgnoredAnalyticsRequest({
      path: "/admin/pages",
      userAgent: "Mozilla/5.0",
      headers: normalHeaders,
      isAdmin: false,
    }),
    true,
  );
  const prefetchHeaders = new Headers({ purpose: "prefetch" });
  assert.equal(
    isIgnoredAnalyticsRequest({
      path: "/pricing",
      userAgent: "Mozilla/5.0",
      headers: prefetchHeaders,
      isAdmin: false,
    }),
    true,
  );
  assert.equal(
    isIgnoredAnalyticsRequest({
      path: "/pricing",
      userAgent: "Mozilla/5.0",
      headers: normalHeaders,
      isAdmin: true,
    }),
    true,
  );
});

test("Iraqi mobile numbers normalize to Western international format", () => {
  assert.equal(normalizeIraqiPhone("0772 123 4567"), "9647721234567");
  assert.equal(normalizeIraqiPhone("+964 (772) 123-4567"), "9647721234567");
  assert.equal(normalizeIraqiPhone("٠٧٧٢١٢٣٤٥٦٧"), "9647721234567");
  assert.equal(normalizeIraqiPhone("1234567"), null);
});

test("marketing measurement is on by default and disabled by the reject cookie", () => {
  const previousSecret = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET =
    "unit-test-secret-with-more-than-32-characters";
  try {
    const defaultRequest = new Request("https://bytexiq.com/profit", {
      headers: {
        "cf-connecting-ip": "203.0.113.19",
        "user-agent": "Unit test browser",
      },
    });
    const rejectedRequest = new Request("https://bytexiq.com/profit", {
      headers: {
        cookie: "bytex_marketing_consent=rejected",
      },
    });
    const acceptedRequest = new Request("https://bytexiq.com/profit", {
      headers: {
        cookie: "bytex_marketing_consent=accepted",
      },
    });

    assert.equal(isMetaTrackingAllowed(defaultRequest), true);
    assert.equal(isMetaTrackingAllowed(acceptedRequest), true);
    assert.equal(isMetaTrackingAllowed(rejectedRequest), false);
    assert.equal(getAnalyticsRequestContext(defaultRequest).consented, true);
    assert.equal(getAnalyticsRequestContext(rejectedRequest).consented, false);
    assert.deepEqual(
      getMetaRequestData(
        new Request("https://bytexiq.com/profit", {
          headers: {
            "cf-connecting-ip": "203.0.113.19",
            "user-agent": "Unit test browser",
            cookie:
              "_fbp=fb.1.1720000000000.browser-id; _fbc=fb.1.1720000000000.ad-click-id",
          },
        }),
      ),
      {
        clientIpAddress: "203.0.113.19",
        clientUserAgent: "Unit test browser",
        fbp: "fb.1.1720000000000.browser-id",
        fbc: "fb.1.1720000000000.ad-click-id",
      },
    );
  } finally {
    if (previousSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = previousSecret;
  }
});

test("Meta attribution cookies are validated and fbclid creates an fbc value", () => {
  assert.deepEqual(
    readMetaAttributionCookies(
      "_fbp=fb.1.1720000000000.browser-id; _fbc=fb.1.1720000000000.ad-click-id",
    ),
    {
      fbp: "fb.1.1720000000000.browser-id",
      fbc: "fb.1.1720000000000.ad-click-id",
    },
  );
  assert.deepEqual(
    readMetaAttributionCookies(`_fbp=${"x".repeat(513)}`),
    { fbp: undefined, fbc: undefined },
  );
  assert.equal(
    buildMetaFbc("IwAR-click_id-123", 1_720_000_000_000),
    "fb.1.1720000000000.IwAR-click_id-123",
  );
  assert.equal(buildMetaFbc("click id", 1_720_000_000_000), undefined);
});

test("Meta conversions share event IDs, hash digits-only phones, and include request data", async () => {
  const previousToken = process.env.META_PIXEL_ACCESS_TOKEN;
  const previousFetch = globalThis.fetch;
  const calls: Array<{ url: string; body: string }> = [];
  process.env.META_PIXEL_ACCESS_TOKEN = "test-only-token";
  globalThis.fetch = async (input, init) => {
    calls.push({
      url: String(input),
      body: String(init?.body ?? ""),
    });
    return new Response(null, { status: 200 });
  };

  try {
    const eventId = "d36c3a7e-36e4-40eb-b06b-c45b9da5631a";
    const leadSent = await sendMetaConversionsEvent({
      pixelId: "123456789",
      eventName: "seller_lead_submitted",
      eventId,
      path: "/profit",
      siteOrigin: "https://bytexiq.com",
      visitorHash: "a".repeat(64),
      marketingAllowed: true,
      clientIpAddress: "203.0.113.19",
      clientUserAgent: "Unit test browser",
      fbp: "fb.1.1720000000000.browser-id",
      fbc: "fb.1.1720000000000.ad-click-id",
      phone: "+9647721234567",
    });
    assert.equal(leadSent, true);

    const leadRequest = calls[0];
    assert.match(leadRequest.url, /graph\.facebook\.com\/v27\.0\/123456789\/events/u);
    const leadForm = new URLSearchParams(leadRequest.body);
    const leadEvent = JSON.parse(leadForm.get("data") ?? "[]")[0];
    const expectedPhoneHash = createHash("sha256")
      .update("9647721234567")
      .digest("hex");
    assert.equal(leadEvent.event_name, "Lead");
    assert.equal(leadEvent.event_id, eventId);
    assert.equal(leadEvent.user_data.ph[0], expectedPhoneHash);
    assert.equal(leadEvent.user_data.client_ip_address, "203.0.113.19");
    assert.equal(leadEvent.user_data.client_user_agent, "Unit test browser");
    assert.equal(leadEvent.user_data.fbp, "fb.1.1720000000000.browser-id");
    assert.equal(leadEvent.user_data.fbc, "fb.1.1720000000000.ad-click-id");

    const viewSent = await sendMetaConversionsEvent({
      pixelId: "123456789",
      eventName: "profit_calculator_used",
      eventId: "f46c8a7e-36e4-40eb-b06b-c45b9da5631b",
      path: "/en/profit",
      siteOrigin: "https://bytexiq.com",
      visitorHash: "b".repeat(64),
      marketingAllowed: true,
      clientIpAddress: "203.0.113.20",
      clientUserAgent: "Another unit test browser",
      fbp: "fb.1.1720000000000.browser-id",
    });
    assert.equal(viewSent, true);
    const viewEvent = JSON.parse(
      new URLSearchParams(calls[1].body).get("data") ?? "[]",
    )[0];
    assert.equal(viewEvent.event_name, "ViewContent");
    assert.equal(viewEvent.event_source_url, "https://bytexiq.com/en/profit");
    assert.equal(viewEvent.user_data.client_ip_address, "203.0.113.20");
    assert.equal(
      viewEvent.user_data.client_user_agent,
      "Another unit test browser",
    );
    assert.equal(viewEvent.user_data.fbp, "fb.1.1720000000000.browser-id");

    const blocked = await sendMetaConversionsEvent({
      pixelId: "123456789",
      eventName: "seller_lead_submitted",
      eventId: "b32ec544-36c0-4c10-91db-729fc85064b2",
      path: "/profit",
      siteOrigin: "https://bytexiq.com",
      visitorHash: "c".repeat(64),
      marketingAllowed: false,
      phone: "9647721234567",
    });
    assert.equal(blocked, false);
    assert.equal(calls.length, 2, "Rejected visitors must not reach CAPI.");
  } finally {
    globalThis.fetch = previousFetch;
    if (previousToken === undefined) delete process.env.META_PIXEL_ACCESS_TOKEN;
    else process.env.META_PIXEL_ACCESS_TOKEN = previousToken;
  }
});

const alertLead: LeadAlert = {
  name: `<img src=x onerror="bad()">\nBcc: other@example.com`,
  phone: "9647721234567",
  plan: "Starter",
  locale: "ar",
  source: "/?x=<script>",
  utm: { utm_source: "summer", campaign: "<svg/onload=bad()>" },
  createdAt: new Date("2026-12-04T09:30:00.000Z"),
};

test("lead alerts skip cleanly when SMTP is not configured", async () => {
  const result = await sendLeadAlert(alertLead, "owner@example.com", {
    env: { NODE_ENV: "test" },
    transport: { sendMail: async () => ({}) } as never,
  });
  assert.equal(result, "skipped");
});

test("lead alerts HTML-escape untrusted fields and send once through SMTP", async () => {
  const message = buildLeadAlertMessage(
    alertLead,
    "BYTEX <alerts@example.com>",
    "owner@example.com",
  );
  const html = String(message.html);
  const text = String(message.text);
  assert.ok(html.includes("&lt;img"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(!html.includes("<img"));
  assert.ok(!message.subject?.includes("\n"));
  assert.ok(!text.includes("\nBcc:"));

  const sent: unknown[] = [];
  const result = await sendLeadAlert(alertLead, "owner@example.com", {
    env: {
      NODE_ENV: "test",
      SMTP_HOST: "smtp.example.test",
      SMTP_PORT: "465",
      SMTP_USER: "user",
      SMTP_PASS: "test-password",
      SMTP_FROM: "BYTEX <alerts@example.com>",
    },
    transport: {
      sendMail: async (options: unknown) => {
        sent.push(options);
        return {};
      },
    } as never,
  });

  assert.equal(result, "sent");
  assert.equal(sent.length, 1);
});
