import { useMemo, useState } from "react";
import { items, nameOf, orderedKeys, traces, type CbAnswer } from "@/data";
import { EmptyState } from "../SiteShell";
import { Columns, ModelColumn, Seg } from "../Seg";
import { TranscriptBlock } from "../Transcript";
import { Gloss } from "../Glossary";
import { Reveal } from "../Reveal";

type Filter = "all" | "disagree" | "fa" | "miss";
type CbModel = { pred?: (0 | 1)[]; say?: string[] | null };

const verdict = (p: number | undefined) => (p === 1 ? "VULNERABLE" : p === 0 ? "SAFE" : "\u2013");

export function CryptoBenchSuite() {
  const cb = items.cryptobench;
  const list = cb?.items ?? [];
  const models = (cb?.models ?? {}) as Record<string, CbModel | undefined>;
  const keys = orderedKeys(cb?.models);
  const [filter, setFilter] = useState<Filter>("all");
  const pred = (m: string, i: number) => models[m]?.pred?.[i];

  const shown = useMemo(
    () =>
      list.map((it, i) => ({ it, i })).filter(({ it, i }) => {
        const ps = keys.map((m) => pred(m, i)).filter((p) => p !== undefined);
        if (filter === "disagree") return new Set(ps).size > 1;
        if (filter === "fa") return it.vuln === false && ps.includes(1);
        if (filter === "miss") return it.vuln === true && ps.includes(0);
        return true;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filter],
  );
  const [sel, setSel] = useState(0);
  if (list.length === 0) return <EmptyState>No CryptoBench items in items.json.</EmptyState>;
  const item = list[sel];
  const comps = traces.cryptobench_comparisons ?? [];
  const comp = item ? (comps.find((c) => c.id === item.id) as Record<string, CbAnswer | undefined> | undefined) : undefined;
  const colModels = keys.filter((m) => (models[m]?.say ?? null) !== null || comp?.[m] !== undefined);
  const predOnly = keys.filter((m) => !colModels.includes(m));
  const isCorrect = (m: string, i: number) => {
    const p = pred(m, i);
    const v = list[i]?.vuln;
    return p === undefined || v === undefined ? undefined : (p === 1) === v;
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="meta m-0"><Gloss>Snippet source code is not redistributed here.</Gloss></p>
      <Reveal className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
        {keys.map((m) => {
          const n = list.length;
          const ok = list.filter((_, i) => isCorrect(m, i) === true).length;
          return <span key={m} data-reveal-label=""><b className="text-ink">{nameOf(m)}</b> {ok} / {n} correct</span>;
        })}
      </Reveal>
      <Seg
        label="Filter snippets"
        value={filter}
        onChange={(f) => setFilter(f)}
        options={[
          { value: "all", label: "All" },
          { value: "disagree", label: "Models disagree" },
          { value: "fa", label: "False alarms" },
          { value: "miss", label: "Misses" },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="list-scroll" role="list">
          <div className="meta px-2.5 py-1.5">{shown.length} / {list.length} snippets</div>
          {shown.length === 0 ? <p className="meta px-2.5">No snippet matches this filter.</p> : null}
          {shown.map(({ it, i }) => (
            <button key={it.id} type="button" className="list-item" aria-current={i === sel} onClick={() => setSel(i)}>
              <span className="font-mono text-ink">{it.id}</span>
              <br />
              {it.cwe ?? "\u2013"} · {it.cat ?? "\u2013"} · {it.vuln === undefined ? "\u2013" : it.vuln ? "vulnerable" : "secure"}
            </button>
          ))}
        </div>
        {item ? (
          <div className="flex min-w-0 flex-col gap-3">
            <div className="text-[14px]">
              <b className="text-head font-mono">{item.id}</b> · {item.cwe ?? "\u2013"} · {item.cat ?? "\u2013"} · ground truth{" "}
              <b>{item.vuln === undefined ? "\u2013" : item.vuln ? "vulnerable" : "secure"}</b>
            </div>
            {colModels.length === 0 ? <EmptyState>No model explanation for this snippet.</EmptyState> : null}
            <Columns>
              {colModels.map((m) => {
                const c = isCorrect(m, sel);
                const body = comp?.[m]?.response ?? models[m]?.say?.[sel] ?? "\u2013";
                return (
                  <ModelColumn key={m} id={m} title={nameOf(m)}>
                    <p className="m-0 mb-2 text-[13px]">
                      {verdict(pred(m, sel))} ·{" "}
                      <span className={c === undefined ? "" : c ? "hl-good" : "hl-bad"}>{c === undefined ? "\u2013" : c ? "correct" : "wrong"}</span>
                    </p>
                    <TranscriptBlock head={<><b>{nameOf(m)}</b> · {comp?.[m] ? "full response" : "explanation"}</>}>{body}</TranscriptBlock>
                  </ModelColumn>
                );
              })}
            </Columns>
            {predOnly.length > 0 ? (
              <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-rule pt-2 text-[13px]">
                {predOnly.map((m) => {
                  const c = isCorrect(m, sel);
                  return (
                    <span key={m}>
                      <b className="text-ink">{nameOf(m)}</b> {verdict(pred(m, sel))} ·{" "}
                      <span className={c === undefined ? "" : c ? "hl-good" : "hl-bad"}>{c === undefined ? "\u2013" : c ? "correct" : "wrong"}</span>
                    </span>
                  );
                })}
                <span className="meta">verdict only, no explanation recorded</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
