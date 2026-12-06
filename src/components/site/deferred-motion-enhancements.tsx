"use client";

import { useEffect, useState } from "react";

type MotionEnhancementsComponent =
  typeof import("./motion-enhancements").MotionEnhancements;

export function DeferredMotionEnhancements() {
  const [MotionEnhancements, setMotionEnhancements] =
    useState<MotionEnhancementsComponent | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      void import("./motion-enhancements").then((module) => {
        if (!cancelled) {
          setMotionEnhancements(() => module.MotionEnhancements);
        }
      });
    }, 1200);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, []);

  return MotionEnhancements ? <MotionEnhancements /> : null;
}
