import { useState } from "react";
import { items, MODEL_ORDER, nameOf, orderedKeys, seriesColor, traces, type CtfAnswer } from "@/data";
import { EmptyState } from "../SiteShell";
import { Columns, ModelColumn } from "../Seg";
import { UnitGrid } from "../UnitGrid";
import { Gloss } from "../Glossary";
import { cellDelay, Reveal } from "../Reveal";

const TURN_SLOTS = 8;
const DEFAULT_TASK = "04-RSA/33-reiwa-rot13";

export function CtfSuite() {
  const ctf = items.ctf;
  const list = ctf?.items ?? [];
  const models = (ctf?.models ?? {}) as Record<string, { solved?: (0 | 1)[]; turns?: number[] } | undefined>;
  const keys = orderedKeys(ctf?.models);
  const cats = [...new Set(list.map((t) => t.cat ?? "\u2013"))];
  const baseCat = ctf?.base_by_category ?? {};
  const hasBaseCats = Object.keys(baseCat).length > 0;
  const hl = traces.aicrypto_ctf_highlights ?? [];
  const [sel, setSel] = useState(() => hl.find((h) => h.id === DEFAULT_TASK)?.id ?? hl[0]?.id);
  const cur = hl.find((h) => h.id === sel);
  const rec = cur as unknown as Record<string, CtfAnswer | undefined> | undefined;
  const present = MODEL_ORDER.filter((m) => rec?.[m] && typeof rec[m] === "object");

  return (
    <div className="flex flex-col gap-4">
      {list.length === 0 || keys.length === 0 ? (
        <EmptyState>No CTF results in items.json.</EmptyState>
      ) : (
        <Reveal className="figure-stage flex flex-col gap-4 p-4">
          {hasBaseCats ? <p className="meta m-0" data-reveal-label=""><Gloss>Base: category totals only</Gloss></p> : null}
          {cats.map((cat) => {
            const idx = list.map((t, i) => ({ t, i })).filter(({ t }) => (t.cat ?? "\u2013") === cat);
            const b = baseCat[cat];
            return (
              <div key={cat}>
                <p className="m-0 mb-1 text-[13px]" data-reveal-label="">
                  <b className="text-ink">{cat}</b> <span className="meta">· {idx.length} tasks · Base {b ? `${b[0]} / ${b[1]}` : "\u2013"}</span>
                </p>
                <UnitGrid
                  ariaLabel={`CTF ${cat} results`}
                  labelWidth={50}
                  rows={keys.map((m) => ({
                    key: m,
                    label: nameOf(m),
                    color: seriesColor(m),
                    cells: idx.map(({ t, i }) => {
                      const s = models[m]?.solved?.[i];
                      const tu = models[m]?.turns?.[i];
                      return { id: t.id, on: s === 1, tip: `${nameOf(m)} · ${t.id} · ${s === 1 ? "solved" : s === 0 ? "not solved" : "\u2013"} · ${tu ?? "\u2013"} turns` };
                    }),
                  }))}
                />
              </div>
            );
          })}
        </Reveal>
      )}
      <h3 className="m-0 mt-2 text-[18px] font-semibold">Highlights</h3>
      {hl.length === 0 ? (
        <EmptyState>No CTF highlights in traces_arena.json.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="list-scroll">
            {hl.map((h) => (
              <button key={h.id} type="button" className="list-item" aria-current={h.id === sel} onClick={() => setSel(h.id)}>
                <span className="font-mono text-ink">{h.id}</span>
                <br />
                {h.category ?? "\u2013"}
              </button>
            ))}
          </div>
          {cur ? (
            <Reveal className="flex min-w-0 flex-col gap-3">
              <p className="m-0 text-[14px]" data-reveal-label=""><b className="text-head font-mono">{cur.id}</b> · {cur.category ?? "\u2013"}</p>
              <p className="meta m-0"><Gloss>No transcript is recorded for these tasks; only the outcome is kept.</Gloss></p>
              <Columns>
                {present.map((m, mi) => {
                  const a = rec?.[m];
                  const turns = a?.turns;
                  return (
                    <ModelColumn key={m} id={m} title={nameOf(m)}>
                      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
                        <dt className="meta">outcome</dt>
                        <dd className="m-0" data-reveal-label=""><span className={a?.solved === undefined ? "" : a.solved ? "hl-good" : "hl-bad"}>{a?.solved === undefined ? "\u2013" : a.solved ? "solved" : "not solved"}</span></dd>
                        <dt className="meta">turns</dt>
                        <dd className="m-0">
                          <span className="mr-2 inline-flex gap-[2px] align-middle" aria-hidden>
                            {Array.from({ length: TURN_SLOTS }, (_, i) => (
                              <span key={i} data-reveal-cell="" className="inline-block h-2.5 w-2.5 rounded-[1px] border border-rule" style={{ background: turns !== undefined && i < turns ? seriesColor(m) : "var(--ol-grid)", ...cellDelay(mi * TURN_SLOTS + i, present.length * TURN_SLOTS) }} />
                            ))}
                          </span>
                          <span data-reveal-label="">{turns ?? "\u2013"}</span>
                        </dd>
                        <dt className="meta">tool calls</dt>
                        <dd className="m-0" data-reveal-label="">{a?.tool_calls ?? "\u2013"}</dd>
                        <dt className="meta">submitted</dt>
                        <dd className="m-0 font-mono break-all" data-reveal-label="">{a?.submitted ? <code className="tc-code">{a.submitted}</code> : "\u2013"}</dd>
                      </dl>
                    </ModelColumn>
                  );
                })}
              </Columns>
            </Reveal>
          ) : null}
        </div>
      )}
    </div>
  );
}
