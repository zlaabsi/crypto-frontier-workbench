import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type RefObject } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const viewportChecks = new Set<() => void>();
let initialMountBatch = true;

function checkViewport() {
  viewportChecks.forEach((check) => check());
}

function subscribeViewport(check: () => void) {
  if (viewportChecks.size === 0) {
    window.addEventListener("scroll", checkViewport, { passive: true });
    window.addEventListener("resize", checkViewport, { passive: true });
  }
  viewportChecks.add(check);
  queueMicrotask(() => { initialMountBatch = false; });
  return () => {
    viewportChecks.delete(check);
    if (viewportChecks.size === 0) {
      window.removeEventListener("scroll", checkViewport);
      window.removeEventListener("resize", checkViewport);
    }
  };
}

/** Height-based visibility also works for wide SVGs clipped by their scroll container. */
export function isRevealInView(rect: Pick<DOMRectReadOnly, "top" | "bottom" | "height">, viewportTop: number, viewportBottom: number, atBottom: boolean) {
  const viewportHeight = viewportBottom - viewportTop;
  const visibleHeight = Math.max(0, Math.min(rect.bottom, viewportBottom) - Math.max(rect.top, viewportTop));
  if (rect.height <= 0 || visibleHeight <= 0) return false;
  return visibleHeight >= rect.height * 0.6
    || (rect.height > viewportHeight * 0.7 && rect.top <= viewportTop + viewportHeight * 0.45)
    || atBottom;
}

export function prefersReducedMotion() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION).matches;
}

/** Reveals one graphic once it is comfortably in view, with visible-by-default fallbacks. */
export function useReveal<T extends HTMLElement | SVGElement>(): { ref: RefObject<T | null>; isIn: boolean; isSettled: boolean } {
  const ref = useRef<T>(null);
  const [isIn, setIsIn] = useState(false);
  const [isSettled, setIsSettled] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    document.documentElement.classList.add("js-reveal");

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      setIsIn(true);
      setIsSettled(true);
      return;
    }

    let revealed = false;
    let queued = false;
    let frame = 0;
    let mountFrame = 0;
    let stopEntrance: (() => void) | undefined;
    let finish: ReturnType<typeof setTimeout> | undefined;
    let safety: ReturnType<typeof setTimeout> | undefined;
    let startDelay: ReturnType<typeof setTimeout> | undefined;
    const atPageBottom = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    const inView = () => isRevealInView(element.getBoundingClientRect(), 0, window.innerHeight, atPageBottom());
    let delayAtMount = initialMountBatch && !element.closest('[data-reveal-fast="true"]') && inView();
    const reveal = (animate = true) => {
      if (revealed) return;
      revealed = true;
      if (animate) {
        // Snapshot only this root's existing marks. Later filter/slider marks never enter.
        const marks = Array.from(element.querySelectorAll<HTMLElement | SVGElement>("[data-reveal-axis], [data-reveal-bar], [data-reveal-line], [data-reveal-dot], [data-reveal-cell], [data-reveal-label]"))
          .filter((mark) => mark.closest("[data-reveal]") === element);
        marks.forEach((mark) => mark.setAttribute("data-reveal-animate", ""));
        element.setAttribute("data-reveal-entering", "");
        const settle = () => {
          element.removeAttribute("data-reveal-entering");
          marks.forEach((mark) => mark.removeAttribute("data-reveal-animate"));
          setIsSettled(true);
        };
        const started = () => {
          element.removeEventListener("animationstart", started);
          if (finish !== undefined) clearTimeout(finish);
          const requestedWindow = Number(element.getAttribute("data-reveal-duration"));
          const entranceWindow = Number.isFinite(requestedWindow) && requestedWindow > 0
            ? requestedWindow
            : element.closest('[data-reveal-fast="true"]') ? 500 : 1200;
          finish = setTimeout(settle, entranceWindow);
        };
        element.addEventListener("animationstart", started);
        stopEntrance = () => element.removeEventListener("animationstart", started);
        // Retire even if rendering is suspended; normal retirement starts at the first painted animation.
        finish = setTimeout(settle, 2500);
      } else {
        setIsSettled(true);
      }
      setIsIn(true);
      observer.unobserve(element);
      if (safety !== undefined) clearTimeout(safety);
    };
    const scheduleReveal = (safetyOverride = false) => {
      if (queued || revealed) return;
      queued = true;
      const start = () => {
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            queued = false;
            const rect = element.getBoundingClientRect();
            if (rect.bottom <= 0) reveal(false);
            else if (inView() || (safetyOverride && rect.top < window.innerHeight && rect.bottom > 0)) reveal();
          });
        });
      };
      if (delayAtMount && !safetyOverride) {
        delayAtMount = false;
        startDelay = setTimeout(start, 350);
      }
      else start();
    };
    const check = () => {
      if (revealed) return;
      const rect = element.getBoundingClientRect();
      if (rect.bottom <= 0) reveal(false);
      else if (inView()) scheduleReveal();
    };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.boundingClientRect.bottom <= 0) reveal(false);
        else if (entry.isIntersecting && isRevealInView(entry.boundingClientRect, entry.rootBounds?.top ?? 0, entry.rootBounds?.bottom ?? window.innerHeight, atPageBottom())) scheduleReveal();
      }
    }, { threshold: [0, 0.25, 0.6, 1] });
    observer.observe(element);
    const unsubscribe = subscribeViewport(check);
    // Scroll restoration can leave earlier graphics entirely above the viewport.
    mountFrame = requestAnimationFrame(() => {
      mountFrame = requestAnimationFrame(() => {
        check();
      });
    });
    safety = setTimeout(() => {
      const rect = element.getBoundingClientRect();
      if (rect.bottom <= 0) reveal(false);
      else if (rect.top < window.innerHeight && rect.bottom > 0) scheduleReveal(true);
    }, 2500);

    return () => {
      observer.disconnect();
      unsubscribe();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(mountFrame);
      if (safety !== undefined) clearTimeout(safety);
      if (finish !== undefined) clearTimeout(finish);
      if (startDelay !== undefined) clearTimeout(startDelay);
      stopEntrance?.();
      element.removeAttribute("data-reveal-entering");
      element.querySelectorAll("[data-reveal-animate]").forEach((mark) => mark.removeAttribute("data-reveal-animate"));
    };
  }, []);

  useEffect(() => {
    if (!isIn) return;
    if (prefersReducedMotion()) {
      setIsSettled(true);
      return;
    }
    const settled = setTimeout(() => setIsSettled(true), 1250);
    return () => clearTimeout(settled);
  }, [isIn]);

  return { ref, isIn, isSettled };
}

export function Reveal({ children, className = "", ...props }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  const { ref, isIn, isSettled } = useReveal<HTMLDivElement>();
  return <div {...props} ref={ref} data-reveal="" className={`${className}${isIn ? " is-in" : ""}${isSettled ? " is-settled" : ""}`}>{children}</div>;
}

/** Bars stagger by 40ms and never contribute more than 350ms of stagger. */
export function barDelay(index: number): CSSProperties {
  return { "--reveal-delay": `${Math.min(index * 40, 350)}ms` } as CSSProperties;
}

/** Any number of cells finishes its stagger within 400ms (600ms including the fade). */
export function cellDelay(index: number, total: number): CSSProperties {
  const delay = total <= 1 ? 0 : Math.min(400, (index * 400) / (total - 1));
  return { "--reveal-delay": `${delay}ms` } as CSSProperties;
}

/** Horizontal wipes share a delay across rows, with proportional normal/fast caps. */
export function columnDelay(column: number, columns: number): CSSProperties {
  const progress = columns <= 1 ? 0 : Math.max(0, Math.min(1, column / (columns - 1)));
  return { "--reveal-delay": `${progress * 400}ms`, "--reveal-fast-delay": `${progress * 250}ms` } as CSSProperties;
}
