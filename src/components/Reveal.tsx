import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type RefObject } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION).matches;
}

/** Reveals one graphic at 25% visibility, once, with a visible-by-default fallback. */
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
      return;
    }

    let revealed = false;
    let safety: ReturnType<typeof setTimeout> | undefined;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      setIsIn(true);
      observer.unobserve(element);
      if (safety !== undefined) clearTimeout(safety);
    };
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.25)) reveal();
    }, { threshold: 0.25 });
    observer.observe(element);
    safety = setTimeout(reveal, 2500);

    return () => {
      observer.disconnect();
      if (safety !== undefined) clearTimeout(safety);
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
