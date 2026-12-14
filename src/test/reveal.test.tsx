import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LineChart } from "@/components/builder/AbChart";
import { columnDelay, isRevealInView, Reveal } from "@/components/Reveal";

const series = [{
  key: "test",
  label: "test",
  color: "var(--c-v4)",
  steps: [{ step: 0, tamper: 1 }, { step: 1, tamper: 2 }],
  get: (step: { tamper?: number }) => step.tamper,
}];

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.documentElement.classList.remove("js-reveal");
});

describe("chart reveal fallbacks", () => {
  it("renders a chart in its final state when reduced motion is requested", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    const { container } = render(<LineChart w={320} h={160} yLabel="test" series={series} />);
    expect(container.querySelector("svg[data-reveal]")).toHaveClass("is-in");
    expect(container.querySelector("[data-reveal-line]")).toHaveAttribute("pathLength", "1");
  });

  it("makes every mark visible when IntersectionObserver is unavailable", () => {
    const original = globalThis.IntersectionObserver;
    Object.defineProperty(globalThis, "IntersectionObserver", { configurable: true, value: undefined });
    const { container } = render(<LineChart w={320} h={160} yLabel="test" series={series} />);
    expect(container.querySelector("svg[data-reveal]")).toHaveClass("is-in");
    expect(container.querySelector("[data-reveal-line]")).toBeInTheDocument();
    Object.defineProperty(globalThis, "IntersectionObserver", { configurable: true, value: original });
  });

  it("waits two animation frames and animates only the marks present at entrance", () => {
    vi.useFakeTimers();
    let intersect: IntersectionObserverCallback | undefined;
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.push(callback); return frames.length; });
    vi.stubGlobal("cancelAnimationFrame", () => {});
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: IntersectionObserverCallback) { intersect = callback; }
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ x: 0, y: 0, top: 0, bottom: 100, left: 0, right: 100, width: 100, height: 100, toJSON: () => ({}) });
    const { container, rerender } = render(<div data-reveal-fast="true"><Reveal><span data-reveal-cell="" /></Reveal></div>);
    const root = container.querySelector("[data-reveal]");
    act(() => intersect?.([{ isIntersecting: true, intersectionRatio: 1, boundingClientRect: { top: 0, bottom: 100, height: 100 } } as IntersectionObserverEntry], {} as IntersectionObserver));
    const tick = () => act(() => { frames.splice(0).forEach((callback) => callback(0)); });
    tick();
    expect(root).not.toHaveClass("is-in");
    tick();
    expect(root).toHaveClass("is-in");
    expect(root).toHaveAttribute("data-reveal-entering");
    expect(container.querySelector("[data-reveal-cell]")).toHaveAttribute("data-reveal-animate");
    if (!root) throw new Error("Missing reveal root");
    fireEvent.animationStart(root);
    rerender(<div data-reveal-fast="true"><Reveal><span data-reveal-cell="" /><span data-reveal-dot="" /></Reveal></div>);
    expect(container.querySelector("[data-reveal-dot]")).not.toHaveAttribute("data-reveal-animate");
    act(() => vi.advanceTimersByTime(1200));
    expect(root).not.toHaveAttribute("data-reveal-entering");
    expect(container.querySelector("[data-reveal-animate]")).toBeNull();
  });

  it("spreads horizontal wipe delays across columns with 400ms and 250ms caps", () => {
    expect(columnDelay(0, 45)).toEqual({ "--reveal-delay": "0ms", "--reveal-fast-delay": "0ms" });
    expect(columnDelay(44, 45)).toEqual({ "--reveal-delay": "400ms", "--reveal-fast-delay": "250ms" });
    expect(columnDelay(0, 1)).toEqual({ "--reveal-delay": "0ms", "--reveal-fast-delay": "0ms" });
  });

  function viewportChart(top: number, height: number) {
    vi.useFakeTimers();
    vi.stubGlobal("innerHeight", 800);
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(2000);
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => setTimeout(() => callback(0), 16));
    vi.stubGlobal("cancelAnimationFrame", clearTimeout);
    let callback: IntersectionObserverCallback | undefined;
    vi.stubGlobal("IntersectionObserver", class {
      constructor(cb: IntersectionObserverCallback) { callback = cb; }
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    const rect = { x: 0, y: top, top, bottom: top + height, left: 0, right: 100, width: 100, height, toJSON: () => ({}) };
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(rect);
    const { container } = render(<div data-reveal-fast="true"><Reveal><span data-reveal-cell="" /></Reveal></div>);
    return { root: container.querySelector("[data-reveal]"), notify: () => act(() => callback?.([{ isIntersecting: true, boundingClientRect: rect, rootBounds: { top: 0, bottom: 800 } } as IntersectionObserverEntry], {} as IntersectionObserver)) };
  }

  it("does not reveal a chart entirely below the viewport at the safety timeout", () => {
    const { root } = viewportChart(1200, 200);
    act(() => vi.advanceTimersByTime(4000));
    expect(root).not.toHaveClass("is-in");
  });

  it("reveals a partly visible chart at the safety timeout when the observer did not fire", () => {
    const { root } = viewportChart(750, 200);
    act(() => vi.advanceTimersByTime(2400));
    expect(root).not.toHaveClass("is-in");
    act(() => vi.advanceTimersByTime(150));
    expect(root).toHaveClass("is-in");
  });

  it("starts at 60% height visibility, but not 59%", () => {
    expect(isRevealInView({ top: 682, bottom: 882, height: 200 }, 0, 800, false)).toBe(false);
    const { root, notify } = viewportChart(680, 200);
    notify();
    act(() => vi.advanceTimersByTime(32));
    expect(root).toHaveClass("is-in");
  });

  it("starts a tall chart when its top reaches 45% of viewport height", () => {
    expect(isRevealInView({ top: 361, bottom: 1361, height: 1000 }, 0, 800, false)).toBe(false);
    const { root, notify } = viewportChart(360, 1000);
    notify();
    act(() => vi.advanceTimersByTime(32));
    expect(root).toHaveClass("is-in");
  });

  it("allows a partly visible last chart at the bottom but never an off-screen one", () => {
    expect(isRevealInView({ top: 750, bottom: 950, height: 200 }, 0, 800, true)).toBe(true);
    expect(isRevealInView({ top: 900, bottom: 1100, height: 200 }, 0, 800, true)).toBe(false);
  });

  it("shows charts entirely above the viewport without animating", () => {
    const { root } = viewportChart(-300, 200);
    act(() => vi.advanceTimersByTime(32));
    expect(root).toHaveClass("is-in");
    expect(root).not.toHaveAttribute("data-reveal-entering");
  });

  it("waits 350ms before the two-frame entrance for charts eligible on initial load", async () => {
    vi.resetModules();
    const { Reveal: InitialReveal } = await import("@/components/Reveal");
    viewportChart(0, 200);
    const { container } = render(<InitialReveal><span data-reveal-cell="" /></InitialReveal>);
    const root = container.querySelector("[data-reveal]");
    act(() => vi.advanceTimersByTime(350));
    expect(root).not.toHaveClass("is-in");
    act(() => vi.advanceTimersByTime(100));
    expect(root).toHaveClass("is-in");
  });
});
