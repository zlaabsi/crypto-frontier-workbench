import { scaleLinear } from "d3-scale";
import { Link } from "@tanstack/react-router";
import { benchmarks, dpo, fmt, halo, nameOf, orderedGenerations, seriesColor, traces, MODEL_ORDER, type CtfAnswer, type Generation } from "@/data";
import { EmptyState } from "../SiteShell";
import { Gloss } from "../Glossary";
import { barDelay, cellDelay, Reveal, useReveal } from "../Reveal";

export function Figure({ n, caption, children }: { n: number; caption: React.ReactNode; children: React.ReactNode }) {
  return (
    <figure className="mx-0 mt-6 mb-3">
      <Reveal className="figure-stage p-4">{children}</Reveal>
      <figcaption className="fig-caption"><b>Figure {n}.</b> {caption}</figcaption>
    </figure>
  );
}

function Bar({ value, color, max = 100, index = 0 }: { value: number | undefined; color: string; max?: number; index?: number }) {
  const w = value === undefined ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="relative h-2 rounded-[1px] bg-grid" data-reveal-axis="">
      <div className="absolute inset-y-0 left-0 rounded-[1px]" data-reveal-bar="x" style={{ width: `${w}%`, background: color, ...barDelay(index) }} />
    </div>
  );
}

type Suite = { title: string; desc: string; get: (g: Generation) => number | undefined };

export function SuitesFigure() {
  const gens = orderedGenerations();
  const base = gens.find((g) => g.id === "base");
  const fam = base?.pqc?.families;
  const pqcN = fam ? Object.values(fam).reduce((a, f) => a + (f?.n ?? 0), 0) : undefined;
  const suites: Suite[] = [
    { title: "PQC-Frontier", desc: `${fmt(pqcN)} post-quantum tasks solved with tools in a sandbox.`, get: (g) => g.pqc?.mean },
    { title: "General", desc: "IFEval, MATH-500 and MMLU-Pro: a check that nothing else got worse.", get: (g) => g.general?.overall },
    { title: "CryptoBench", desc: `${fmt(base?.cb?.n)} Python snippets to label as vulnerable or safe.`, get: (g) => g.cb?.acc },
    { title: "AICrypto MCQ", desc: `${fmt(base?.mcq?.n)} expert multiple-choice questions.`, get: (g) => g.mcq?.acc },
    { title: "AICrypto CTF", desc: `${fmt(base?.ctf?.n)} capture-the-flag challenges solved by running code.`, get: (g) => g.ctf?.acc },
  ];
  if (gens.length === 0) return <EmptyState>No generation results in benchmarks.json.</EmptyState>;
  return (
    <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
      {suites.map((s, si) => {
        const bv = base ? s.get(base) : undefined;
        return (
          <div key={s.title} className="min-w-0">
            <h3 className="m-0 text-[15px] font-semibold">{s.title}</h3>
            <p className="suite-desc m-0 mb-2 text-[13px] leading-snug text-ol-muted"><Gloss>{s.desc}</Gloss></p>
            <div className="relative">
              <div className="grid items-center gap-x-2 gap-y-1.5" style={{ gridTemplateColumns: "34px minmax(0,1fr) 48px" }}>
                {gens.map((g, gi) => (
                  <div key={g.id} className="contents">
                    <span className="text-[12px] text-ink2" data-reveal-label="">{nameOf(g.id)}</span>
                    <Bar value={s.get(g)} color={seriesColor(g.id)} index={si * gens.length + gi} />
                    <span className="num text-right text-[12px] text-ink" data-reveal-label="">{fmt(s.get(g), 2)}</span>
                  </div>
                ))}
              </div>
              {bv !== undefined ? (
                <div className="pointer-events-none absolute inset-y-[-3px] left-[42px] right-[56px]" aria-hidden data-reveal-axis="">
                  <div className="absolute inset-y-0 border-l border-dashed border-ol-muted" style={{ left: `${bv}%` }} />
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function StagesFigure() {
  const stages = halo.stages ?? [];
  if (stages.length === 0) return <EmptyState>No stages in halo_recipes.json.</EmptyState>;
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {stages.map((s, i) => {
        const branch = s.id.startsWith("v4_dpo");
        return (
          <li key={s.id} className={branch ? "ml-6 border-l border-rule pl-3" : ""} data-reveal-axis="">
            <Link to="/builder" className="grid items-center gap-x-3 gap-y-1 rounded-md px-1 py-1.5 hover:bg-panel" style={{ gridTemplateColumns: "minmax(0,1fr) 64px" }}>
              <span className="min-w-0 text-[14px] leading-snug text-ink" data-reveal-dot="" style={barDelay(i)}>
                {s.name ?? s.id} <code className="tc-code text-ink2">{s.method ?? "\u2013"}</code>
              </span>
              <span className="num row-span-2 self-end text-right text-[13px] text-ink" data-reveal-label="">{s.moe_drift_pct === undefined ? "\u2013" : `${fmt(s.moe_drift_pct, 2)}%`}</span>
              <Bar value={s.moe_drift_pct} color="var(--ol-ink)" index={i} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const SLOTS = 8;
export function CtfMini() {
  const hl = traces.aicrypto_ctf_highlights ?? [];
  const h = hl.find((x) => x.id === "04-RSA/33-reiwa-rot13") ?? hl[0];
  if (!h) return <EmptyState>No CTF highlight.</EmptyState>;
  const rec = h as unknown as Record<string, CtfAnswer | undefined>;
  const present = MODEL_ORDER.filter((m) => rec[m] && typeof rec[m] === "object");
  return (
    <div className="text-[13px]">
      <p className="m-0 mb-2 font-mono text-[12.5px] text-ink break-all" data-reveal-label="">{h.id}</p>
      {present.map((m, mi) => {
        const a = rec[m];
        return (
          <div key={m} className="grid items-center gap-2 py-0.5" style={{ gridTemplateColumns: "28px auto minmax(0,1fr)" }}>
            <span className="text-ink2" data-reveal-label="">{nameOf(m)}</span>
            <span className="inline-flex gap-[2px]" aria-label={`${fmt(a?.turns)} turns`}>
              {Array.from({ length: SLOTS }, (_, i) => (
                <span key={i} data-reveal-cell="" className="inline-block h-2.5 w-2.5 rounded-[1px]" style={{ ...(a?.turns !== undefined && i < a.turns ? { background: seriesColor(m) } : { background: "var(--ol-grid)", border: "0.6px solid var(--ol-rule)" }), ...cellDelay(mi * SLOTS + i, present.length * SLOTS) }} />
              ))}
            </span>
            <span className="text-ink" data-reveal-label="">{a?.solved === undefined ? "\u2013" : a.solved ? "solved" : "not solved"}</span>
          </div>
        );
      })}
    </div>
  );
}

export function DpoMini() {
  const cats = Object.entries(dpo.categories ?? {});
  if (cats.length === 0) return <EmptyState>No categories.</EmptyState>;
  const max = Math.max(...cats.map(([, n]) => n));
  return (
    <div className="flex flex-col gap-1.5 text-[12px]">
      {cats.map(([k, n], i) => (
        <div key={k}>
          <div className="flex justify-between gap-2 text-ink2" data-reveal-label=""><span className="min-w-0 truncate">{k}</span><span className="num text-ink">{n}</span></div>
          <Bar value={n} max={max} color="var(--ol-ink)" index={i} />
        </div>
      ))}
    </div>
  );
}

export function ScatterMini() {
  const { ref, isIn, isSettled } = useReveal<SVGSVGElement>();
  const pts = (benchmarks.ablations ?? []).filter((a) => typeof a.pqc === "number" && typeof a.drift === "number");
  const base = (benchmarks.generations ?? []).find((g) => g.id === "base")?.pqc?.mean;
  if (pts.length === 0) return <EmptyState>No ablations.</EmptyState>;
  const W = 280, H = 170, M = { t: 10, r: 10, b: 24, l: 30 };
  const vals = [...pts.map((a) => a.pqc as number), ...(base !== undefined ? [base] : [])];
  const y = scaleLinear().domain([Math.min(...vals), Math.max(...vals)]).nice(3).range([H - M.b, M.t]);
  const x = scaleLinear().domain([0, 100]).range([M.l, W - M.r]);
  const yt = y.ticks(3).slice(0, 3);
  const xt = [0, 50, 100];
  return (
    <svg ref={ref} data-reveal="" viewBox={`0 0 ${W} ${H}`} className={`block h-auto w-full${isIn ? " is-in" : ""}${isSettled ? " is-settled" : ""}`} role="img" aria-label="Ablations, PQC against expert drift share">
      <g className="chart-grid" data-reveal-axis="">{yt.map((t) => <line key={t} x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} />)}</g>
      <g className="chart-axis" data-reveal-axis="">
        <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} />
        {xt.map((t) => <text key={t} x={x(t)} y={H - M.b + 15} textAnchor={t === 0 ? "start" : t === 100 ? "end" : "middle"}>{t}</text>)}
        {yt.map((t) => <text key={t} x={M.l - 5} y={y(t) + 4} textAnchor="end">{t}</text>)}
      </g>
      {base !== undefined ? <line data-reveal-axis="" className="chart-ref" x1={M.l} x2={W - M.r} y1={y(base)} y2={y(base)} /> : null}
      {pts.map((a, i) => (
        <g key={a.id}>
          {a.champion ? <circle data-reveal-dot="" style={{ stroke: "var(--ol-ink)", strokeWidth: 1.8, ...barDelay(i) }} cx={x(a.drift as number)} cy={y(a.pqc as number)} r={6.5} fill="none" /> : null}
          <circle data-reveal-dot="" className="chart-dot" cx={x(a.drift as number)} cy={y(a.pqc as number)} r={4} style={{ fill: a.gen ? seriesColor(a.gen) : "var(--c-base)", ...barDelay(i) }} />
        </g>
      ))}
    </svg>
  );
}
