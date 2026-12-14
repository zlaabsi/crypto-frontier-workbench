import { useRef, useState } from "react";
import { columnDelay, useReveal } from "./Reveal";

export interface UnitCell { id: string; on: boolean; tip: string; mark?: boolean }
export interface UnitRow { key: string; label: string; color: string; cells: UnitCell[] }

interface Props { rows: UnitRow[]; perLine?: number; size?: number; gap?: number; labelWidth?: number; ariaLabel: string }

/** One small square per item; filled with the series colour when on. Arrow keys move focus. */
export function UnitGrid({ rows, perLine = 45, size = 10, gap = 2, labelWidth = 96, ariaLabel }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const { ref: revealRef, isIn, isSettled } = useReveal<SVGSVGElement>();
  const [active, setActive] = useState(0);
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);

  const step = size + gap;
  const rowGap = 8;
  const cols = Math.min(perLine, Math.max(1, ...rows.map((r) => r.cells.length)));
  let y = 0;
  const layout = rows.map((r) => {
    const lines = Math.max(1, Math.ceil(r.cells.length / perLine));
    const top = y;
    y += lines * step + rowGap;
    return { r, top };
  });
  const flat = layout.flatMap(({ r, top }) =>
    r.cells.map((c, i) => ({ c, color: r.color, x: labelWidth + (i % perLine) * step, y: top + Math.floor(i / perLine) * step })),
  );
  const width = labelWidth + cols * step;
  const height = Math.max(step, y - rowGap);

  function show(el: Element, text: string) {
    const w = wrap.current;
    if (!w) return;
    const a = el.getBoundingClientRect();
    const b = w.getBoundingClientRect();
    const x = Math.max(0, Math.min(a.left - b.left, b.width - 240));
    setTip({ x, y: a.bottom - b.top + 6, text });
  }

  function onKey(e: React.KeyboardEvent<SVGSVGElement>) {
    const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: perLine, ArrowUp: -perLine }[e.key];
    if (delta === undefined) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(flat.length - 1, active + delta));
    setActive(next);
    const el = wrap.current?.querySelector<SVGRectElement>(`[data-i="${next}"]`);
    el?.focus();
  }

  if (flat.length === 0) return null;
  return (
    <div ref={wrap} className="relative">
      <div className="table-scroll">
        <svg ref={revealRef} data-reveal="" width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={`${isIn ? "is-in" : ""}${isSettled ? " is-settled" : ""}`} role="group" aria-label={ariaLabel} onKeyDown={onKey}>
          <g className="chart-axis" data-reveal-label="">
            {layout.map(({ r, top }) => (
              <text key={r.key} x={0} y={top + size - 1}>{r.label}</text>
            ))}
          </g>
          {flat.map(({ c, color, x, y: cy }, i) => (
            <g key={i}>
              <rect
                data-i={i}
                data-reveal-cell=""
                x={x}
                y={cy}
                width={size}
                height={size}
                rx={1}
                tabIndex={i === active ? 0 : -1}
                aria-label={c.tip}
                style={{ ...(c.on ? { fill: color } : { fill: "var(--ol-grid)", stroke: "var(--ol-rule)", strokeWidth: 0.6 }), ...columnDelay((x - labelWidth) / step, cols) }}
                onMouseEnter={(e) => show(e.currentTarget, c.tip)}
                onMouseLeave={() => setTip(null)}
                onFocus={(e) => { setActive(i); show(e.currentTarget, c.tip); }}
                onBlur={() => setTip(null)}
              />
              {c.mark ? <rect data-reveal-cell="" style={{ fill: "var(--c-bad)", ...columnDelay((x - labelWidth) / step, cols) }} x={x + size - 3} y={cy} width={3} height={3} pointerEvents="none" /> : null}
            </g>
          ))}
        </svg>
      </div>
      {tip ? (
        <div className="tc-tooltip pointer-events-none absolute z-10" style={{ left: tip.x, top: tip.y }}>{tip.text}</div>
      ) : null}
    </div>
  );
}
