import { scaleLinear } from "d3-scale";
import { useMemo, useState } from "react";
import { benchmarks, fmt, nameOf, seriesColor, type Ablation, type Generation } from "@/data";
import { EmptyState } from "../SiteShell";
import { Seg } from "../Seg";
import { SPLIT_NOTE } from "./ConfigBuilder";
import { MODEL_ORDER } from "@/data";
import { Gloss } from "../Glossary";
import { barDelay, useReveal } from "../Reveal";

type Metric = "pqc" | "general" | "cb" | "mcq" | "ctf";
const METRICS: { value: Metric; label: string; base: (g: Generation | undefined) => number | undefined }[] = [
  { value: "pqc", label: "PQC", base: (g) => g?.pqc?.mean },
  { value: "general", label: "General", base: (g) => g?.general?.overall },
  { value: "cb", label: "CryptoBench", base: (g) => g?.cb?.acc },
  { value: "mcq", label: "MCQ", base: (g) => g?.mcq?.acc },
  { value: "ctf", label: "CTF", base: (g) => g?.ctf?.acc },
];
const COLS: { key: keyof Ablation; label: string; int?: boolean; text?: boolean }[] = [
  { key: "id", label: "id", text: true }, { key: "label", label: "label", text: true }, { key: "gen", label: "gen", text: true },
  { key: "drift", label: "drift" }, { key: "champion", label: "champion", text: true },
  { key: "pqc", label: "PQC" }, { key: "T1", label: "T1" }, { key: "T3", label: "T3" }, { key: "T4", label: "T4" },
  { key: "tamper", label: "tamper" }, { key: "general", label: "general" },
  { key: "cb", label: "CB" }, { key: "cb_f1", label: "CB F1" }, { key: "cb_fpr", label: "CB FPR" },
  { key: "mcq", label: "MCQ" }, { key: "mcq_correct", label: "MCQ correct", int: true },
  { key: "ctf", label: "CTF" }, { key: "ctf_solved", label: "CTF solved", int: true },
];
const cell = (a: Ablation, c: (typeof COLS)[number]) => {
  const v = a[c.key];
  if (c.text) return v === null ? "\u2013" : c.key === "gen" || c.key === "champion" ? (typeof v === "string" ? nameOf(v) : "\u2013") : fmt(v);
  return fmt(v, c.int ? undefined : 2);
};

const W = 760, H = 380, M = { t: 16, r: 16, b: 44, l: 48 }, STRIP = 70;

export function AblationExplorer() {
  const abl = benchmarks.ablations ?? [];
  const base = (benchmarks.generations ?? []).find((g) => g.id === "base");
  const [metric, setMetric] = useState<Metric>("pqc");
  const [sel, setSel] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: keyof Ablation; dir: 1 | -1 } | null>(null);
  const { ref: box, isIn, isSettled } = useReveal<HTMLDivElement>();
  const m = METRICS.find((x) => x.value === metric)!;
  const baseVal = m.base(base);

  const pts = abl.filter((a) => typeof a[metric] === "number");
  const vals = [...pts.map((a) => a[metric] as number), ...(baseVal !== undefined ? [baseVal] : [])];
  const y = scaleLinear().domain(vals.length ? [Math.min(...vals), Math.max(...vals)] : [0, 1]).nice().range([H - M.b, M.t]);
  const plotR = W - M.r - STRIP - 12;
  const x = scaleLinear().domain([0, 100]).range([M.l, plotR]);
  const stripX0 = W - M.r - STRIP;
  const nullPts = pts.filter((a) => a.drift === null || a.drift === undefined);
  const pos = (a: Ablation) => {
    if (a.drift === null || a.drift === undefined) {
      const i = nullPts.indexOf(a);
      return { cx: stripX0 + STRIP / 2 + ((i % 3) - 1) * 14, cy: y(a[metric] as number) };
    }
    return { cx: x(a.drift), cy: y(a[metric] as number) };
  };

  // Champions sharing a position get one ring and one joined label.
  const champGroups: { ids: string[]; pos: { cx: number; cy: number }; label: string }[] = [];
  for (const a of pts.filter((p) => p.champion)) {
    const p = pos(a);
    const g = champGroups.find((c) => Math.abs(c.pos.cx - p.cx) < 0.5 && Math.abs(c.pos.cy - p.cy) < 0.5);
    if (g) g.ids.push(a.id); else champGroups.push({ ids: [a.id], pos: p, label: "" });
  }
  for (const g of champGroups) {
    const ch = g.ids.map((id) => pts.find((p) => p.id === id)?.champion).filter((c): c is NonNullable<typeof c> => !!c);
    g.label = MODEL_ORDER.filter((mm) => ch.includes(mm as never)).map(nameOf).join(" · ");
  }

  const sorted = useMemo(() => {
    if (!sort) return abl;
    return [...abl].sort((a, b) => {
      const va = a[sort.key], vb = b[sort.key];
      if (va === undefined || va === null) return 1;
      if (vb === undefined || vb === null) return -1;
      return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir;
    });
  }, [abl, sort]);

  if (abl.length === 0) return <EmptyState>No ablations in benchmarks.json.</EmptyState>;
  const hov = abl.find((a) => a.id === hover);
  const hp = hov && typeof hov[metric] === "number" ? pos(hov) : null;
  const bw = box.current?.getBoundingClientRect().width ?? W;

  return (
    <div className="flex flex-col gap-4">
      <Seg label="Y metric" value={metric} onChange={setMetric} options={METRICS.map(({ value, label }) => ({ value, label }))} />
      <div ref={box} data-reveal="" className={`figure-stage relative p-2${isIn ? " is-in" : ""}${isSettled ? " is-settled" : ""}`}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Ablations: ${m.label} against MoE expert drift share`}>
          <g className="chart-grid" data-reveal-axis="">
            {y.ticks(5).map((t) => <line key={t} x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} />)}
          </g>
          <g className="chart-axis" data-reveal-axis="">
            <line x1={M.l} x2={plotR} y1={H - M.b} y2={H - M.b} />
            {x.ticks(5).map((t) => <text key={t} x={x(t)} y={H - M.b + 16} textAnchor="middle">{t}</text>)}
            {y.ticks(5).map((t) => <text key={t} x={M.l - 6} y={y(t) + 4} textAnchor="end">{t}</text>)}
            <text x={(M.l + plotR) / 2} y={H - 8} textAnchor="middle">MoE expert drift share (%)</text>
            <text x={stripX0 + STRIP / 2} y={M.t + 2} textAnchor="middle">drift not</text>
            <text x={stripX0 + STRIP / 2} y={M.t + 16} textAnchor="middle">measured</text>
            <line x1={stripX0} x2={stripX0} y1={M.t + 22} y2={H - M.b} />
          </g>
          {baseVal !== undefined ? (
            <>
              <line data-reveal-axis="" className="chart-ref" x1={M.l} x2={W - M.r} y1={y(baseVal)} y2={y(baseVal)} />
              <text data-reveal-label="" className="chart-axis" x={M.l + 4} y={y(baseVal) - 5} style={{ fontSize: 12, fill: "var(--ol-ink2)" }}>Base</text>
            </>
          ) : null}
          {champGroups.map((g, i) => {
            const { cx, cy } = g.pos;
            const above = cy - 14 >= M.t + 10;
            return (
              <g key={g.ids.join()} pointerEvents="none">
                <circle data-reveal-dot="" style={{ stroke: "var(--ol-ink)", strokeWidth: 2.4, ...barDelay(i) }} cx={cx} cy={cy} r={9} fill="none" />
                <text data-reveal-label="" x={Math.min(cx + 12, W - M.r - 4)} y={above ? cy - 10 : cy + 22} textAnchor={cx + 12 > W - M.r - 60 ? "end" : "start"} style={{ fontSize: 12, fill: "var(--ol-ink)", fontWeight: 600 }}>{g.label}</text>
              </g>
            );
          })}
          {pts.map((a, i) => {
            const { cx, cy } = pos(a);
            const on = a.id === sel;
            return (
              <g key={a.id}>
                {on ? <circle data-reveal-dot="" cx={cx} cy={cy} r={12} fill="none" style={{ stroke: "var(--ol-ink2)", strokeWidth: 1, strokeDasharray: "2 2" }} /> : null}
                <circle
                  data-reveal-dot=""
                  className="chart-dot cursor-pointer"
                  cx={cx} cy={cy} r={6}
                  style={{ fill: a.gen ? seriesColor(a.gen) : "var(--c-base)", ...barDelay(i) }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${a.label ?? a.id}: ${fmt(a[metric], 2)}`}
                  aria-pressed={on}
                  onClick={() => setSel(a.id)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(a.id); } }}
                  onMouseEnter={() => setHover(a.id)} onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(a.id)} onBlur={() => setHover(null)}
                />
              </g>
            );
          })}
        </svg>
        {hov && hp ? (
          <div className="tc-tooltip pointer-events-none absolute z-10" style={{ left: Math.min((hp.cx / W) * bw + 12, bw - 260), top: (hp.cy / H) * (bw * (H / W)) + 12 }}>
            <b>{hov.label ?? hov.id}</b>
            <br />
            {COLS.filter((c) => !c.text && hov[c.key] !== undefined && hov[c.key] !== null).map((c) => `${c.label} ${cell(hov, c)}`).join(" · ")}
          </div>
        ) : null}
      </div>
      <p className="meta m-0"><Gloss>{SPLIT_NOTE}</Gloss></p>
      <p className="meta m-0"><Gloss>{`Ringed points are generation champions. Checkpoints without a ${m.label} score are left out of the plot.`}</Gloss></p>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {COLS.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
                  <button type="button" onClick={() => setSort((s) => ({ key: c.key, dir: s?.key === c.key && s.dir === 1 ? -1 : 1 }))}>
                    {c.label}{sort?.key === c.key ? (sort.dir === 1 ? " \u2191" : " \u2193") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((a) => (
              <tr key={a.id} aria-selected={a.id === sel} className="cursor-pointer" tabIndex={0} onClick={() => setSel(a.id)} onKeyDown={(e) => { if (e.key === "Enter") setSel(a.id); }}>
                {COLS.map((c) => <td key={c.key}>{cell(a, c)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
