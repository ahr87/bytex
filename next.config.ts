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
  allowedDevOrigins: [
    process.env.REPLIT_DEV_DOMAIN ?? "*.replit.dev",
    "127.0.0.1",
    "localhost",
  ],
};

export default nextConfig;
