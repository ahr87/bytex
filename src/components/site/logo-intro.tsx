"use client";

import { useEffect, useState } from "react";

export function LogoIntro({ skipLabel }: { skipLabel: string }) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (
      !skipLabel ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const introKey = "bytex-logo-intro-seen";
    try {
      if (window.sessionStorage.getItem(introKey)) return;
      window.sessionStorage.setItem(introKey, "1");
    } catch {
      return;
    }

    const mark = document.getElementById("home-brand-mark");
    let timer = 0;
    const frame = window.requestAnimationFrame(() => {
      mark?.classList.add("logo-intro");
      setActive(true);
      timer = window.setTimeout(() => {
        mark?.classList.remove("logo-intro");
        setActive(false);
      }, 1100);
    });

    return () => {
      window.cancelAnimationFrame(frame);
      if (timer) window.clearTimeout(timer);
      mark?.classList.remove("logo-intro");
    };
  }, [skipLabel]);

  if (!active) return null;

  return (
    <button
      type="button"
      onClick={() => {
        document
          .getElementById("home-brand-mark")
          ?.classList.remove("logo-intro");
        setActive(false);
      }}
      className="intro-skip absolute end-0 top-full z-20 mt-1 whitespace-nowrap rounded-full border border-white/15 bg-[#07131f]/90 px-3 py-1 text-xs text-[#cfe0ea]"
    >
      {skipLabel}
    </button>
  );
}
