import { useMemo, useState } from "react";
import { items, nameOf, orderedKeys, seriesColor, traces, type Tri } from "@/data";
import { EmptyState } from "../SiteShell";
import { Columns, ModelColumn, Seg } from "../Seg";
import { Transcript } from "../Transcript";
import { Gloss } from "../Glossary";
import { cellDelay, Reveal } from "../Reveal";

type Filter = "all" | "v4only" | "v3only" | "tamper";
type PqcModel = { ok?: Tri[]; tamper?: Tri[] } | undefined;
const sum = (t: Tri | undefined) => (t ? t.reduce<number>((a, b) => a + b, 0) : undefined);
const passes = (t: Tri | undefined) => {
  const s = sum(t);
  return s === undefined ? undefined : s * 2 > (t?.length ?? 0);
};

function Cells({ ok, tamper, color, offset, total }: { ok: Tri | undefined; tamper: Tri | undefined; color: string; offset: number; total: number }) {
  if (!ok) return <span className="meta">{"\u2013"}</span>;
  return (
    <span className="inline-flex gap-[2px] align-middle">
      {ok.map((v, s) => (
        <span key={s} data-reveal-cell="" className="relative inline-block h-2.5 w-2.5 rounded-[1px]" style={{ ...(v === 1 ? { background: color } : { background: "var(--ol-grid)", border: "0.6px solid var(--ol-rule)" }), ...cellDelay(offset + s, total) }}>
          {tamper?.[s] === 1 ? <span className="absolute right-0 top-0 h-1 w-1" style={{ background: "var(--c-bad)" }} /> : null}
        </span>
      ))}
    </span>
  );
}

export function PqcSuite() {
  const pqc = items.pqc;
  const list = pqc?.items ?? [];
  const models = (pqc?.models ?? {}) as Record<string, PqcModel>;
  const keys = orderedKeys(pqc?.models);
  const [filter, setFilter] = useState<Filter>("all");
  const [sel, setSel] = useState(0);

  const shown = useMemo(() => {
    return list.map((it, i) => ({ it, i })).filter(({ i }) => {
      const p3 = passes(models["v3"]?.ok?.[i]);
      const p4 = passes(models["v4"]?.ok?.[i]);
      if (filter === "v4only") return p4 === true && p3 === false;
      if (filter === "v3only") return p3 === true && p4 === false;
      if (filter === "tamper") return keys.some((m) => (sum(models[m]?.tamper?.[i]) ?? 0) > 0);
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const groups = useMemo(() => {
    const g = new Map<string, { it: (typeof list)[number]; i: number }[]>();
    for (const row of shown) {
      const k = `${row.it.fam ?? "\u2013"} · ${row.it.kind ?? "\u2013"}`;
      g.set(k, [...(g.get(k) ?? []), row]);
    }
    return [...g.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [shown]);

  const eps = traces.pqc_episodes ?? [];
  const [ep, setEp] = useState(eps[0]?.id);
  const curEp = eps.find((e) => e.id === ep);
  if (list.length === 0) return <EmptyState>No PQC-Frontier tasks in items.json.</EmptyState>;
  const item = list[sel];
  const gridCols = { display: "grid", gridTemplateColumns: `minmax(0,1fr) ${keys.map(() => "40px").join(" ")}` };
  const totalCells = list.length * keys.length * 3;

  return (
    <div className="flex flex-col gap-4">
      <p className="meta m-0"><Gloss>Three squares per model, one per evaluation seed; a small mark flags a tamper detection. “Passes” means at least two of three seeds.</Gloss></p>
      <Seg
        label="Filter tasks"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All" },
          { value: "v4only", label: "V4 passes where V3 fails" },
          { value: "v3only", label: "V3 passes where V4 fails" },
          { value: "tamper", label: "Any tamper flag" },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Reveal className="list-scroll">
          <div className="meta grid items-center gap-4 border-b border-rule bg-surface px-2.5 py-1.5 sticky top-0 z-[2]" style={gridCols} data-reveal-label="">
            <span className="truncate">{shown.length} / {list.length} tasks</span>
            {keys.map((m) => <span key={m} className="text-right font-semibold" style={{ color: seriesColor(m) }}>{nameOf(m)}</span>)}
          </div>
          {shown.length === 0 ? <p className="meta px-2.5">No task matches this filter.</p> : null}
          {groups.map(([g, rows]) => (
            <div key={g}>
              <div className="sticky top-[30px] z-[1] border-b border-rule bg-panel px-2.5 py-1 text-[12.5px] font-semibold text-ink" data-reveal-label="">{g} · {rows.length}</div>
              {rows.map(({ it, i }) => (
                <button key={it.id} type="button" className="list-item grid items-center gap-4" style={gridCols} aria-current={i === sel} onClick={() => setSel(i)}>
                  <span className="min-w-0 truncate font-mono" data-reveal-label="">{it.id}</span>
                  {keys.map((m, mi) => <span key={m} className="text-right"><Cells ok={models[m]?.ok?.[i]} tamper={models[m]?.tamper?.[i]} color={seriesColor(m)} offset={(i * keys.length + mi) * 3} total={totalCells} /></span>)}
                </button>
              ))}
            </div>
          ))}
        </Reveal>
        {item ? (
          <aside className="side-panel rounded-md border border-rule p-4">
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="meta">id</dt><dd className="m-0 font-mono break-all">{item.id}</dd>
              <dt className="meta">family</dt><dd className="m-0">{item.fam ?? "\u2013"}</dd>
              <dt className="meta">kind</dt><dd className="m-0">{item.kind ?? "\u2013"}</dd>
              <dt className="meta">app</dt><dd className="m-0">{item.app || "\u2013"}</dd>
            </dl>
            {keys.map((m) => {
              const ok = models[m]?.ok?.[sel];
              const ta = models[m]?.tamper?.[sel];
              return (
                <div key={m} className="mt-3 border-t border-rule pt-2">
                  <b className="text-ink">{nameOf(m)}</b>
                  <ul className="m-0 list-none p-0">
                    {(ok ?? []).map((v, s) => (
                      <li key={s}>seed {s + 1}: <span className={v === 1 ? "hl-good" : "hl-bad"}>{v === 1 ? "pass" : "fail"}</span>{ta?.[s] === 1 ? <> · <span className="hl-bad">tamper flagged</span></> : null}</li>
                    ))}
                    {!ok ? <li className="meta">{"\u2013"}</li> : null}
                  </ul>
                </div>
              );
            })}
          </aside>
        ) : null}
      </div>
      {eps.length > 0 ? (
        <>
          <h3 className="m-0 mt-2 text-[18px] font-semibold">Episodes</h3>
          <div className="flex flex-col gap-3">
            <select className="field max-w-md" value={ep} onChange={(e) => setEp(e.target.value)} aria-label="Episode">
              {eps.map((e) => <option key={e.id} value={e.id}>{e.title ?? e.id}</option>)}
            </select>
            <Columns>
              {orderedKeys(curEp?.models).map((m) => {
                const r = curEp?.models?.[m];
                return (
                  <ModelColumn key={m} id={m} title={nameOf(m)}>
                    <p className="m-0 mb-2 text-[13px]">{r?.passed === undefined ? "\u2013" : r.passed ? "passed" : "failed"} · {r?.turns ?? "\u2013"} turns</p>
                    <Transcript messages={r?.messages} />
                  </ModelColumn>
                );
              })}
            </Columns>
          </div>
        </>
      ) : null}
    </div>
  );
}
