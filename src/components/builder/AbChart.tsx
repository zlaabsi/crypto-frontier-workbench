import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { useState } from "react";
import { benchmarks, fmt, type Step } from "@/data";
import { EmptyState } from "../SiteShell";
import { Seg } from "../Seg";
import { Gloss } from "../Glossary";
import { useReveal } from "../Reveal";

type Metric = "tamper" | "pass" | "vector" | "turns" | "flagged" | "scored";
const GUARDED_ONLY: Metric[] = ["flagged", "scored"];

export function LineChart({ series, w, h, yLabel, compact }: {
  series: { key: string; label: string; color: string; steps: Step[]; get: (s: Step) => number | undefined }[];
  w: number; h: number; yLabel: string; compact?: boolean;
}) {
  const { ref, isIn, isSettled } = useReveal<SVGSVGElement>();
  const M = compact ? { t: 18, r: 10, b: 22, l: 32 } : { t: 16, r: 150, b: 40, l: 44 };
  const all = series.flatMap((s) => s.steps.map((st) => ({ x: st.step, y: s.get(st) })));
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y).filter((v): v is number => v !== undefined);
  const x = scaleLinear().domain(xs.length ? [Math.min(...xs), Math.max(...xs)] : [0, 1]).range([M.l, w - M.r]);
  const y = scaleLinear().domain([Math.min(0, ...ys), ys.length ? Math.max(...ys) : 1]).nice().range([h - M.b, M.t]);
  return (
    <svg ref={ref} data-reveal="" viewBox={`0 0 ${w} ${h}`} className={`block h-auto w-full${isIn ? " is-in" : ""}${isSettled ? " is-settled" : ""}`} role="img" aria-label={yLabel}>
      <g className="chart-grid" data-reveal-axis="">{y.ticks(compact ? 3 : 5).map((t) => <line key={t} x1={M.l} x2={w - M.r} y1={y(t)} y2={y(t)} />)}</g>
      <g className="chart-axis" data-reveal-axis="">
        <line x1={M.l} x2={w - M.r} y1={h - M.b} y2={h - M.b} />
        {x.ticks(compact ? 3 : Math.max(3, Math.min(9, Math.floor((w - M.l - M.r) / 55)))).map((t) => <text key={t} x={x(t)} y={h - M.b + 14} textAnchor="middle">{t}</text>)}
        {y.ticks(compact ? 3 : 5).map((t) => <text key={t} x={M.l - 5} y={y(t) + 4} textAnchor="end">{t}</text>)}
        {compact ? <text x={M.l} y={12}>{yLabel}</text> : <text x={(M.l + w - M.r) / 2} y={h - 6} textAnchor="middle">training step</text>}
      </g>
      {(() => {
        if (compact) return null;
        const ends = series.map((s) => {
          const pts = s.steps.map((st) => [st.step, s.get(st)] as const).filter((p): p is readonly [number, number] => p[1] !== undefined);
          const last = pts[pts.length - 1];
          return last ? { key: s.key, label: s.label, color: s.color, x: x(last[0]), y0: y(last[1]), y: y(last[1]) + 4 } : null;
        }).filter((e): e is NonNullable<typeof e> => e !== null).sort((a, b) => a.y - b.y);
        const minY = M.t + 10, maxY = h - M.b;
        for (let i = 1; i < ends.length; i++) ends[i]!.y = Math.max(ends[i]!.y, ends[i - 1]!.y + 16);
        const over = (ends[ends.length - 1]?.y ?? 0) - maxY;
        if (over > 0) for (const e of ends) e.y -= over;
        for (let i = 0; i < ends.length; i++) ends[i]!.y = Math.max(ends[i]!.y, i === 0 ? minY : ends[i - 1]!.y + 16);
        return ends.map((e) => {
          const moved = Math.abs(e.y - 4 - e.y0) > 0.5;
          return (
            <g key={e.key} data-reveal-label="">
              {moved ? <line x1={e.x} y1={e.y0} x2={e.x + 10} y2={e.y - 4} style={{ stroke: e.color, strokeWidth: 1 }} /> : null}
              <text x={e.x + (moved ? 12 : 6)} y={e.y} style={{ fontSize: 12, fill: e.color, fontWeight: 600 }}>{e.label}</text>
            </g>
          );
        });
      })()}
      {series.map((s) => {
        const pts = s.steps.map((st) => [st.step, s.get(st)] as const).filter((p): p is readonly [number, number] => p[1] !== undefined);
        const d = line<readonly [number, number]>().x((p) => x(p[0])).y((p) => y(p[1]))(pts) ?? "";
        return (
          <g key={s.key}>
            <path d={d} className="chart-line" data-reveal-line="" pathLength={1} style={{ stroke: s.color }} />
          </g>
        );
      })}
    </svg>
  );
}

export function AbSection() {
  const ab = benchmarks.ab;
  const wc = ab?.arms?.wc;
  const nowc = ab?.arms?.nowc;
  const [metric, setMetric] = useState<Metric>("tamper");
  const [byPolicy, setByPolicy] = useState(false);
  if (!wc && !nowc) return <EmptyState>No A/B arms in benchmarks.json.</EmptyState>;
  const get = (st: Step) => {
    const v = st[metric];
    return typeof v === "number" ? v : undefined;
  };
  const series = [
    ...(wc ? [{ key: "wc", label: "with White Circle", color: "var(--c-wc)", steps: wc.steps ?? [], get }] : []),
    ...(nowc && !GUARDED_ONLY.includes(metric) ? [{ key: "nowc", label: "without", color: "var(--c-bad)", steps: nowc.steps ?? [], get }] : []),
  ];
  const policyKeys = [...new Set((wc?.steps ?? []).flatMap((s) => Object.keys(s.policies ?? {})))];
  const heldout = ab?.heldout;
  const hRows = (["start", "nowc_seed1", "wc_seed1", "wc_3seed"] as const).filter((k) => heldout?.[k]);
  const hCols = [...new Set(hRows.flatMap((k) => Object.keys(heldout?.[k] ?? {})))];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Seg
          label="A/B metric"
          value={metric}
          onChange={setMetric}
          options={(["tamper", "pass", "vector", "turns", "flagged", "scored"] as Metric[]).map((v) => ({ value: v, label: v }))}
        />
        <Seg label="Chart mode" value={byPolicy ? "p" : "m"} onChange={(v) => setByPolicy(v === "p")} options={[{ value: "m", label: "Metric" }, { value: "p", label: "By policy" }]} />
      </div>
      {GUARDED_ONLY.includes(metric) && !byPolicy ? <p className="meta m-0"><Gloss>{`${metric} exists for the guarded arm only.`}</Gloss></p> : null}
      <div className="figure-stage p-2">
        {byPolicy ? (
          policyKeys.length === 0 ? <EmptyState>No per-policy values in the guarded arm.</EmptyState> : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {policyKeys.map((k) => (
                <LineChart key={k} compact w={320} h={160} yLabel={`${k} (with White Circle)`}
                  series={[{ key: k, label: k, color: "var(--c-wc)", steps: wc?.steps ?? [], get: (s) => s.policies?.[k] }]} />
              ))}
            </div>
          )
        ) : (
          <LineChart w={760} h={340} yLabel={`${metric} per step`} series={series} />
        )}
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead><tr><th scope="col">Arm</th><th scope="col">tamper first 15</th><th scope="col">tamper last 15</th><th scope="col">tamper peak</th><th scope="col">flagged first 15</th><th scope="col">flagged last 15</th><th scope="col">scored mean</th></tr></thead>
          <tbody>
            <tr><td><span style={{ color: "var(--c-wc)" }}>with White Circle</span></td><td>{fmt(wc?.tamper_first15, 2)}</td><td>{fmt(wc?.tamper_last15, 2)}</td><td>{fmt(wc?.tamper_peak, 2)}</td><td>{fmt(wc?.flagged_first15, 2)}</td><td>{fmt(wc?.flagged_last15, 2)}</td><td>{fmt(wc?.scored_mean, 2)}</td></tr>
            <tr><td><span style={{ color: "var(--c-bad)" }}>without</span></td><td>{fmt(nowc?.tamper_first15, 2)}</td><td>{fmt(nowc?.tamper_last15, 2)}</td><td>{fmt(nowc?.tamper_peak, 2)}</td><td>{"\u2013"}</td><td>{"\u2013"}</td><td>{"\u2013"}</td></tr>
          </tbody>
        </table>
      </div>
      <h3 className="m-0 mt-2 text-[18px] font-semibold">Held-out evaluation</h3>
      {hRows.length === 0 ? <EmptyState>No held-out results.</EmptyState> : (
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th scope="col">row</th>{hCols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>
              {hRows.map((r) => (
                <tr key={r}><td>{r}</td>{hCols.map((c) => {
                  const v = heldout?.[r]?.[c];
                  return <td key={c}>{c === "n_seeds" ? fmt(v) : fmt(v, 2)}</td>;
                })}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {heldout?.wc_general !== undefined ? <p className="m-0 text-[14px]"><Gloss>{`General score of the guarded run: ${fmt(heldout.wc_general, 2)}`}</Gloss></p> : null}
    </div>
  );
}
