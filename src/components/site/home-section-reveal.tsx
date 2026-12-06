"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function SectionReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (
      !element ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void import("motion").then(({ animate }) => {
          if (!element.isConnected) return;
          void animate(
            element,
            { opacity: [0, 1], y: [18, 0] },
            { duration: 0.62, ease: [0.2, 0.7, 0.2, 1] },
          );
        });
      },
      { threshold: 0.08 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="content-deferred">
      {children}
    </div>
  );
}
