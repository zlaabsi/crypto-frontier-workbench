import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LineChart } from "@/components/builder/AbChart";
import { columnDelay, Reveal } from "@/components/Reveal";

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
    const { container, rerender } = render(<Reveal><span data-reveal-cell="" /></Reveal>);
    const root = container.querySelector("[data-reveal]");
    act(() => intersect?.([{ isIntersecting: true, intersectionRatio: 1 } as IntersectionObserverEntry], {} as IntersectionObserver));
    const tick = () => act(() => { frames.splice(0).forEach((callback) => callback(0)); });
    tick();
    expect(root).not.toHaveClass("is-in");
    tick();
    expect(root).toHaveClass("is-in");
    expect(root).toHaveAttribute("data-reveal-entering");
    expect(container.querySelector("[data-reveal-cell]")).toHaveAttribute("data-reveal-animate");
    if (!root) throw new Error("Missing reveal root");
    fireEvent.animationStart(root);
    rerender(<Reveal><span data-reveal-cell="" /><span data-reveal-dot="" /></Reveal>);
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
});
