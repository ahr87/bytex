"use client";

import { usePathname } from "next/navigation";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const pathname = usePathname() ?? "/";
  const isEnglish = pathname === "/en" || pathname.startsWith("/en/");

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-[#07131f] px-6 text-center text-[#e8f1f7]">
      <div className="max-w-xl">
        <p className="font-brand text-sm font-bold tracking-[0.2em] text-teal">
          BYTEX
        </p>
        <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-6xl">
          {isEnglish ? "Something went wrong" : "حدث خطأ غير متوقع"}
        </h1>
        <p className="mt-4 text-base leading-8 text-paper/70">
          {isEnglish
            ? "The page could not be loaded. Please try again."
            : "تعذّر تحميل الصفحة. يرجى المحاولة مرة أخرى."}
        </p>
        <button
          className="mt-8 min-h-12 rounded-full bg-teal px-6 font-semibold text-ink"
          onClick={reset}
          type="button"
        >
          {isEnglish ? "Try again" : "حاول مرة أخرى"}
        </button>
      </div>
    </main>
  );
}
