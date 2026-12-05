import React, { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "react-router-dom";

/**
 * Scalvea Luxury Page Transition Controller
 * 
 * Guarantees the exact sequence requested:
 * User clicks link -> Loading overlay appears immediately ->
 * Route changes in background -> New page becomes visible ->
 * Loading overlay dissolves smoothly.
 * 
 * - Zero flash of destination page prior to loading animation.
 * - No artificial 850ms/1350ms delays holding the user.
 * - High-speed, lightweight CSS animations (no heavy JS animation loops).
 * - Centralized coordination with history, click capture, popstate, and route readiness.
 * - Respects prefers-reduced-motion.
 * - Guaranteed fail-safe dismissal timeout.
 */

const INITIAL_REVEAL_MS = 700; // Initial visit brand reveal
const MIN_NAV_DISPLAY_MS = 220; // Fast micro-buffer so logo & line animate smoothly (350ms total)
const FADE_OUT_DURATION_MS = 200; // CSS fade out transition duration
const SAFETY_TIMEOUT_MS = 3500; // Fail-safe fallback to prevent stuck overlay

export const PageTransition: React.FC = () => {
  const location = useLocation();
  // Never block initial SSR paint with a fullscreen curtain; only animate route-to-route transitions
  const [isActive, setIsActive] = useState<boolean>(false);
  const [opacity, setOpacity] = useState<number>(0);

  const isInitialMount = useRef<boolean>(true);
  const transitionStartTime = useRef<number>(0);
  const isNavigatingRef = useRef<boolean>(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cleanupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Checks reduced motion preference
  const prefersReducedMotion = useCallback(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // Show transition overlay immediately (called at start of navigation)
  const triggerEnter = useCallback(() => {
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    if (cleanupTimerRef.current) clearTimeout(cleanupTimerRef.current);
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);

    isNavigatingRef.current = true;
    transitionStartTime.current = performance.now();

    const overlay = overlayRef.current;
    if (overlay) {
      overlay.style.transition = prefersReducedMotion() ? "none" : "opacity 80ms ease-out";
      overlay.style.display = "flex";
      overlay.style.pointerEvents = "auto";
      overlay.style.opacity = "1";
    }

    setIsActive(true);
    setOpacity(1);

    // Fail-safe safety timer in case navigation is cancelled or fails
    safetyTimerRef.current = setTimeout(() => {
      triggerExit(false);
    }, SAFETY_TIMEOUT_MS);
  }, [prefersReducedMotion]);

  // Hide transition overlay smoothly (called when new page is mounted and painted)
  const triggerExit = useCallback((isInitial: boolean) => {
    if (!isNavigatingRef.current && !isInitial) return;

    const reduced = prefersReducedMotion();
    const elapsed = performance.now() - transitionStartTime.current;
    const minHold = isInitial ? INITIAL_REVEAL_MS : MIN_NAV_DISPLAY_MS;
    const remainingDelay = reduced ? 0 : Math.max(0, minHold - elapsed);

    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);

    exitTimerRef.current = setTimeout(() => {
      const overlay = overlayRef.current;
      if (overlay) {
        overlay.style.transition = reduced
          ? "none"
          : `opacity ${FADE_OUT_DURATION_MS}ms cubic-bezier(0.16, 1, 0.3, 1)`;
        overlay.style.opacity = "0";
      }
      setOpacity(0);

      // Clean up DOM after fade-out finishes
      if (cleanupTimerRef.current) clearTimeout(cleanupTimerRef.current);
      const cleanupDelay = reduced ? 0 : FADE_OUT_DURATION_MS + 20;

      cleanupTimerRef.current = setTimeout(() => {
        if (overlay) {
          overlay.style.display = "none";
          overlay.style.pointerEvents = "none";
        }
        setIsActive(false);
        isNavigatingRef.current = false;
      }, cleanupDelay);
    }, remainingDelay);
  }, [prefersReducedMotion]);

  // 1. Intercept native link clicks BEFORE React Router unmounts/mounts routes
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a") as HTMLAnchorElement | null;
      if (!anchor || !anchor.href) return;

      // Ignore external, download, new-tab, or non-HTTP links
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      try {
        const targetUrl = new URL(anchor.href, window.location.origin);
        if (targetUrl.origin !== window.location.origin) return;

        // Ignore hash-only anchors on current route (#ingredients, #reviews, etc.)
        const isSamePath = targetUrl.pathname === window.location.pathname;
        const isSameSearch = targetUrl.search === window.location.search;
        if (isSamePath && isSameSearch) {
          return;
        }

        // Trigger the loading overlay at the exact instant of user click
        triggerEnter();
      } catch (_) {}
    };

    // Use capture phase so we run before React Router's internal click handler
    document.addEventListener("click", handleDocumentClick, { capture: true });
    return () => {
      document.removeEventListener("click", handleDocumentClick, { capture: true });
    };
  }, [triggerEnter]);

  // 2. Intercept browser Back/Forward (popstate) navigation
  useEffect(() => {
    const handlePopState = () => {
      triggerEnter();
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [triggerEnter]);

  // 3. Intercept programmatic navigate() calls via history monkey-patch
  useEffect(() => {
    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    window.history.pushState = function (...args) {
      const urlArg = args[2];
      if (urlArg) {
        try {
          const nextUrl = new URL(urlArg.toString(), window.location.origin);
          if (
            nextUrl.pathname !== window.location.pathname ||
            nextUrl.search !== window.location.search
          ) {
            triggerEnter();
          }
        } catch (_) {}
      }
      return originalPushState.apply(this, args);
    };

    window.history.replaceState = function (...args) {
      const urlArg = args[2];
      if (urlArg) {
        try {
          const nextUrl = new URL(urlArg.toString(), window.location.origin);
          if (nextUrl.pathname !== window.location.pathname) {
            triggerEnter();
          }
        } catch (_) {}
      }
      return originalReplaceState.apply(this, args);
    };

    return () => {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
    };
  }, [triggerEnter]);

  // 4. React Router Location Change (fires after destination route component mounts)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      isNavigatingRef.current = false;
      return;
    }

    // Subsequent route change: new page component has now mounted into DOM
    triggerExit(false);
  }, [location.pathname, location.search, triggerExit]);

  // Clean up all timers on unmount
  useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (cleanupTimerRef.current) clearTimeout(cleanupTimerRef.current);
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      id="scalvea-page-transition"
      className="fixed inset-0 z-[99999] bg-[#111111] flex flex-col items-center justify-center overflow-hidden"
      style={{
        opacity,
        display: isActive ? "flex" : "none",
        pointerEvents: isActive ? "auto" : "none",
        transition: prefersReducedMotion()
          ? "none"
          : `opacity ${FADE_OUT_DURATION_MS}ms cubic-bezier(0.16, 1, 0.3, 1)`,
      }}
      role="status"
      aria-live="polite"
      aria-label="Loading Scalvea"
    >
      <div className="relative flex flex-col items-center justify-center -mt-16">
        {/* Brand Name & Tagline */}
        <div className="flex flex-col items-center text-center">
          <h1 className="text-[#F5F5F5] text-4xl md:text-5xl font-chillax font-medium tracking-normal select-none">
            Scalvea
          </h1>
          <p className="text-[#F5F5F5] text-[10px] md:text-xs font-chillax font-light uppercase tracking-[0.4em] mt-3 md:mt-4 select-none">
            CARE YOU DESERVE
          </p>
        </div>

        {/* Thin Animated Loading Line Beneath */}
        <div
          className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-48 sm:w-56 h-[2px] bg-white/15 overflow-hidden flex justify-center rounded-full"
          role="progressbar"
          aria-label="Loading page progress"
        >
          <div className="h-full w-full bg-[#F5F5F5] rounded-full animate-loading-line motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
};

export default PageTransition;
