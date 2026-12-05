import type { NextConfig } from "next";

const remotePatterns: NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
> = [];
const r2PublicUrl = process.env.R2_PUBLIC_URL;

if (r2PublicUrl) {
  try {
    const url = new URL(r2PublicUrl);
    remotePatterns.push({
      protocol: url.protocol.slice(0, -1) as "http" | "https",
      hostname: url.hostname,
      pathname: `${url.pathname.replace(/\/+$/, "")}/**`,
    });
  } catch {
    throw new Error("R2_PUBLIC_URL must be a valid absolute URL.");
  }
}

const nextConfig: NextConfig = {
  output: "standalone",
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  images: { remotePatterns },
  async headers() {
    const production = process.env.NODE_ENV === "production";
    const frameAncestors = production
      ? "frame-ancestors 'none'"
      : "frame-ancestors 'self' https://*.replit.com https://*.replit.dev";
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "font-src 'self' data:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              frameAncestors,
            ].join("; "),
          },
          ...(production
            ? [{ key: "X-Frame-Options", value: "DENY" }]
            : []),
        ],
      },
    ];
  },
  allowedDevOrigins: [
    process.env.REPLIT_DEV_DOMAIN ?? "*.replit.dev",
    "127.0.0.1",
    "localhost",
  ],
};

export default nextConfig;
