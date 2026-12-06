"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

function isAdminOrApiPath(pathname: string) {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api" ||
    pathname.startsWith("/api/")
  );
}

type BrowserViewTransition = {
  finished?: Promise<unknown>;
  updateCallbackDone?: Promise<unknown>;
};

function startPublicViewTransition(callback: () => void | Promise<void>) {
  const viewDocument = document as Document & {
    startViewTransition?: (
      callback: () => void | Promise<void>,
    ) => BrowserViewTransition;
  };
  if (!viewDocument.startViewTransition) return false;
  try {
    const transition = viewDocument.startViewTransition(callback);
    void transition.finished?.catch(() => undefined);
    void transition.updateCallbackDone?.catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

export function PageMotion({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const pageRef = useRef<HTMLDivElement>(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    const element = pageRef.current;
    const previous = previousPath.current;
    previousPath.current = pathname;
    if (
      !element ||
      previous === pathname ||
      isAdminOrApiPath(pathname) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    if ("startViewTransition" in document) return;
    let cancelled = false;
    void import("motion").then(({ animate }) => {
      if (!cancelled && element.isConnected) {
        void animate(
          element,
          { opacity: [0, 1], y: [5, 0] },
          { duration: 0.48, ease: "easeOut" },
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <div
      ref={pageRef}
      className="min-h-[100dvh]"
      style={
        isAdminOrApiPath(pathname)
          ? undefined
          : { viewTransitionName: "page-content" }
      }
    >
      {children}
    </div>
  );
}

export function MotionEnhancements() {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (isAdminOrApiPath(pathname)) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(hover: none), (pointer: coarse)");
    const narrow = window.matchMedia("(max-width: 768px)");
    const onAnchorClick = (event: MouseEvent) => {
      if (media.matches || !("startViewTransition" in document)) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>('a[href^="#"]');
      const href = link?.getAttribute("href");
      if (!link || !href || href === "#") return;
      const destination = document.querySelector(href);
      if (!destination) return;
      event.preventDefault();
      const updateLocation = () => {
        window.history.replaceState(null, "", href);
        destination.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      if (!startPublicViewTransition(updateLocation)) updateLocation();
    };
    const onPageLinkClick = (event: MouseEvent) => {
      if (
        media.matches ||
        !("startViewTransition" in document) ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download"))
        return;
      const url = new URL(link.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        isAdminOrApiPath(url.pathname) ||
        url.href === window.location.href
      )
        return;
      event.preventDefault();
      let navigationStarted = false;
      const started = startPublicViewTransition(() => {
        navigationStarted = true;
        try {
          router.push(`${url.pathname}${url.search}${url.hash}`);
        } catch {
          // A route change may have already interrupted this transition.
        }
        return new Promise<void>((resolve) => window.setTimeout(resolve, 300));
      });
      if (!started && !navigationStarted) {
        router.push(`${url.pathname}${url.search}${url.hash}`);
      }
    };
    if (!media.matches) document.addEventListener("click", onAnchorClick, true);
    if (!media.matches)
      document.addEventListener("click", onPageLinkClick, true);
    const removeAnchorListener = () =>
      document.removeEventListener("click", onAnchorClick, true);
    const removePageLinkListener = () =>
      document.removeEventListener("click", onPageLinkClick, true);
    if (media.matches || coarse.matches || narrow.matches) {
      return () => {
        cancelled = true;
        removeAnchorListener();
        removePageLinkListener();
      };
    }

    const start = async () => {
      if (cancelled) return;
      const { default: Lenis } = await import("lenis");
      if (cancelled) return;
      const lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        anchors: true,
      });
      let frame = 0;
      const raf = (time: number) => {
        lenis.raf(time);
        frame = window.requestAnimationFrame(raf);
      };
      frame = window.requestAnimationFrame(raf);
      cleanup = () => {
        window.cancelAnimationFrame(frame);
        lenis.destroy();
      };
    };

    const idle = (
      window as Window & {
        requestIdleCallback?: (
          cb: () => void,
          opts?: { timeout: number },
        ) => number;
      }
    ).requestIdleCallback;
    let idleId: number | undefined;
    let timeoutId: number | undefined;
    const onLoad = () => {
      if (idle) idleId = idle(() => void start(), { timeout: 1800 });
      else timeoutId = window.setTimeout(() => void start(), 900);
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return () => {
      cancelled = true;
      removeAnchorListener();
      removePageLinkListener();
      window.removeEventListener("load", onLoad);
      if (idleId !== undefined) {
        const cancelIdle = (
          window as Window & { cancelIdleCallback?: (id: number) => void }
        ).cancelIdleCallback;
        cancelIdle?.(idleId);
      }
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      cleanup?.();
    };
  }, [pathname, router]);
  return null;
}
