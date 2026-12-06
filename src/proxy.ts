import { NextRequest, NextResponse } from "next/server";

function configuredMediaOrigin() {
  const publicUrl = process.env.R2_PUBLIC_URL;
  if (!publicUrl) return null;
  try {
    const url = new URL(publicUrl);
    return url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

function contentSecurityPolicy(nonce: string, admin: boolean) {
  const frameAncestors =
    process.env.NODE_ENV === "production"
      ? "frame-ancestors 'none'"
      : "frame-ancestors 'self' https://*.replit.com https://*.replit.dev";
  const scriptSources = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    ...(process.env.NODE_ENV === "development" ? ["'unsafe-eval'"] : []),
    ...(!admin ? ["https://connect.facebook.net"] : []),
  ];
  const mediaOrigin = configuredMediaOrigin();
  const imageSources = [
    "'self'",
    "data:",
    "blob:",
    ...(mediaOrigin ? [mediaOrigin] : []),
    ...(!admin ? ["https://www.facebook.com"] : []),
  ];
  const styleElementSources =
    process.env.NODE_ENV === "development"
      ? "'self' 'unsafe-inline'"
      : `'self' 'nonce-${nonce}'`;

  return [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    "style-src 'self'",
    `style-src-elem ${styleElementSources}`,
    "style-src-attr 'unsafe-inline'",
    `img-src ${imageSources.join(" ")}`,
    "font-src 'self' data:",
    `connect-src 'self'${admin ? "" : " https://www.facebook.com"}`,
    `frame-src 'self'${admin ? "" : " https://www.facebook.com"}`,
    "media-src 'self' data: blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    frameAncestors,
    ...(process.env.NODE_ENV === "production"
      ? ["upgrade-insecure-requests"]
      : []),
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const locale =
    pathname === "/en" || pathname.startsWith("/en/") ? "en" : "ar";
  const headers = new Headers(request.headers);
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const admin =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/");
  headers.set("x-bytex-locale", locale);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", contentSecurityPolicy(nonce, admin));

  const response = NextResponse.next({ request: { headers } });
  if (process.env.CSP_REPORT_ONLY === "1") {
    response.headers.delete("Content-Security-Policy");
    response.headers.set(
      "Content-Security-Policy-Report-Only",
      contentSecurityPolicy(nonce, admin),
    );
  } else {
    response.headers.delete("Content-Security-Policy-Report-Only");
    response.headers.set(
      "Content-Security-Policy",
      contentSecurityPolicy(nonce, admin),
    );
  }
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains",
  );
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (process.env.NODE_ENV === "production") {
    response.headers.set("X-Frame-Options", "DENY");
  }
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()",
  );

  if (admin) {
    response.headers.set(
      "Cache-Control",
      "no-store, max-age=0, must-revalidate",
    );
    response.headers.set("Pragma", "no-cache");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: ["/:path*"],
};
