"use client";

import "./globals.css";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-[#07131f] text-[#e8f1f7]">
        <main className="grid min-h-[100dvh] place-items-center px-6 text-center">
          <div className="max-w-xl">
            <p className="font-brand text-sm font-bold tracking-[0.2em] text-teal">
              BYTEX
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-6xl">
              حدث خطأ غير متوقع
            </h1>
            <p className="mt-3 text-lg" dir="ltr">
              Something went wrong
            </p>
            <p className="mt-4 text-base leading-8 text-paper/70">
              تعذّر تحميل الصفحة. يرجى المحاولة مرة أخرى.
            </p>
            <p className="text-sm leading-8 text-paper/70" dir="ltr">
              The page could not be loaded. Please try again.
            </p>
            <button
              className="mt-8 min-h-12 rounded-full bg-teal px-6 font-semibold text-ink"
              onClick={reset}
              type="button"
            >
              حاول مرة أخرى / Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
