import type { Metadata } from "next";
import { headers } from "next/headers";
import { IBM_Plex_Sans_Arabic, Inter, Poppins } from "next/font/google";
import "./globals.css";

const arabicFont = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-arabic",
  preload: false,
});

const englishFont = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-inter",
  preload: false,
});

const wordmarkFont = Poppins({
  subsets: ["latin"],
  weight: ["700", "800"],
  display: "swap",
  variable: "--font-wordmark",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://bytexiq.com",
  ),
  applicationName: "BYTEX",
  description:
    "BYTEX designs and manages custom online stores for sellers in Iraq.",
  manifest: "/site.webmanifest",
  icons: {
    icon: [{ url: "/brand/bytex-icon.svg", type: "image/svg+xml" }],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (process.env.NEXT_PHASE !== "phase-production-build") {
    const { ensureServerStartup } = await import("@/lib/server-startup");
    await ensureServerStartup();
  }

  const locale = (await headers()).get("x-bytex-locale") === "en" ? "en" : "ar";
  return (
    <html
      className={`${arabicFont.variable} ${englishFont.variable} ${wordmarkFont.variable}`}
      dir={locale === "en" ? "ltr" : "rtl"}
      data-scroll-behavior="smooth"
      lang={locale}
    >
      <body
        style={{
          fontFamily:
            locale === "en"
              ? englishFont.style.fontFamily
              : arabicFont.style.fontFamily,
        }}
      >
        {children}
      </body>
    </html>
  );
}
