import "server-only";

import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { db } from "@/db";
import {
  accounts,
  rateLimits,
  sessions,
  twoFactors,
  users,
  verifications,
} from "@/db/schema";

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const productionUrl = configuredSiteUrl
  ? new URL(configuredSiteUrl).origin
  : "https://bytexiq.com";
const productionOrigin = new URL(productionUrl).origin;

function allowedHosts() {
  const hosts = [new URL(productionUrl).host];
  if (process.env.REPLIT_DEV_DOMAIN) {
    hosts.push(process.env.REPLIT_DEV_DOMAIN);
  }
  if (process.env.NODE_ENV !== "production") {
    hosts.push("localhost:*", "127.0.0.1:*");
  }
  return hosts;
}

function trustedOrigins() {
  const origins = [productionOrigin];
  if (process.env.REPLIT_DEV_DOMAIN) {
    origins.push(`https://${process.env.REPLIT_DEV_DOMAIN}`);
  }
  if (process.env.NODE_ENV !== "production") {
    origins.push("http://localhost:5000", "http://127.0.0.1:5000");
  }
  return origins;
}

function createAuthInstance() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET must be configured before admin auth is used.");
  }

  return betterAuth({
    appName: "BYTEX Admin",
    baseURL: {
      allowedHosts: allowedHosts(),
      protocol: "auto",
      fallback: productionUrl,
    },
    secret,
    trustedOrigins: trustedOrigins(),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        twoFactor: twoFactors,
        rateLimit: rateLimits,
      },
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    session: {
      expiresIn: 60 * 60 * 12,
      disableSessionRefresh: true,
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60 * 15, max: 5 },
        "/sign-up/email": { window: 60 * 15, max: 5 },
        "/two-factor/verify-totp": { window: 60 * 15, max: 5 },
        "/two-factor/verify-backup-code": { window: 60 * 15, max: 5 },
        // Keep the built-in two-factor plugin's burst limit from affecting setup or session flows.
        "/two-factor/*": { window: 60, max: 100 },
      },
    },
    advanced: {
      useSecureCookies: true,
    },
    plugins: [
      twoFactor({
        issuer: "BYTEX",
        skipVerificationOnEnable: false,
        twoFactorCookieMaxAge: 60 * 10,
        backupCodeOptions: { amount: 10, length: 12 },
        accountLockout: {
          enabled: true,
          maxFailedAttempts: 5,
          durationSeconds: 60 * 15,
        },
      }),
      nextCookies(),
    ],
  });
}

type AuthInstance = ReturnType<typeof createAuthInstance>;
let authInstance: AuthInstance | undefined;

export function getAuth(): AuthInstance {
  if (!authInstance) authInstance = createAuthInstance();
  return authInstance;
}
