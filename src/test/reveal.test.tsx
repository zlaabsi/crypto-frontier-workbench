import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LineChart } from "@/components/builder/AbChart";

const series = [{
  key: "test",
  label: "test",
  color: "var(--c-v4)",
  steps: [{ step: 0, tamper: 1 }, { step: 1, tamper: 2 }],
  get: (step: { tamper?: number }) => step.tamper,
}];

afterEach(() => {
  vi.restoreAllMocks();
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
});
