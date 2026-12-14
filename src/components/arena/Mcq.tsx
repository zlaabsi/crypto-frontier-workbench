import { fmt, items, nameOf, orderedKeys, seriesColor, traces, type McqAnswer } from "@/data";
import { EmptyState } from "../SiteShell";
import { Columns, ModelColumn } from "../Seg";
import { Tex } from "../Tex";
import { TranscriptBlock } from "../Transcript";
import { UnitGrid } from "../UnitGrid";
import { Gloss } from "../Glossary";
import { Reveal } from "../Reveal";

const letters = (xs: number[] | undefined) => (xs ?? []).map((i) => String.fromCharCode(65 + i)).join(", ");
const DIFF_MODELS = ["base", "v3", "v4"] as const;

export function McqSuite() {
  const mcq = items.mcq;
  const list = mcq?.items ?? [];
  const models = mcq?.models ?? {};
  const rows = orderedKeys(models).map((m) => ({
    key: m,
    label: m === "base_thinking" ? "Base, thinking on" : nameOf(m),
    color: seriesColor(m),
    cells: list.map((it, i) => {
      const ok = models[m]?.ok?.[i];
      const answered = models[m]?.answered?.[i];
      return {
        id: String(i),
        on: ok === 1,
        tip: `${nameOf(m)} · question ${i + 1} · ${it.dom ?? "\u2013"} · ${it.multi ? "multiple" : "single"} choice · ${ok === 1 ? "correct" : ok === 0 ? "wrong" : "\u2013"}${answered === 0 ? " · no answer" : ""}`,
      };
    }),
  }));
  const thinking = mcq?.thinking as Record<string, unknown> | undefined;
  const diffs = traces.aicrypto_mcq_diffs ?? [];
  return (
    <div className="flex flex-col gap-4">
      <p className="meta m-0"><Gloss>Question text is not redistributed here; only the end of each answer is kept.</Gloss></p>
      {rows.length === 0 || list.length === 0 ? (
        <EmptyState>No MCQ results in items.json.</EmptyState>
      ) : (
        <Reveal className="figure-stage p-4">
          <p className="meta m-0 mb-2" data-reveal-label=""><Gloss>{`${list.length} questions, filled when answered correctly.`}</Gloss></p>
          <UnitGrid rows={rows} ariaLabel="MCQ results per model" labelWidth={130} />
          {thinking ? <p className="meta m-0 mt-2" data-reveal-label="">With thinking on, Base left {fmt(thinking["no_answer"])} of the {list.length} questions unanswered.</p> : null}
        </Reveal>
      )}
      <h3 className="m-0 mt-2 text-[18px] font-semibold">Answers that differ</h3>
      {diffs.length === 0 ? <EmptyState>No MCQ diffs in traces_arena.json.</EmptyState> : null}
      {diffs.map((d) => {
        const rec = d as unknown as Record<string, McqAnswer | undefined>;
        const ref = DIFF_MODELS.map((m) => rec[m]).find(Boolean);
        const present = DIFF_MODELS.filter((m) => rec[m]);
        return (
          <section key={d.id} className="flex flex-col gap-3 border-t border-rule pt-3">
            <p className="m-0 text-[14px]">
              <b className="text-head">Question {d.id}</b> · {ref?.label ?? "\u2013"} · {ref?.multi_select === undefined ? "\u2013" : ref.multi_select ? "multiple choice" : "single choice"} · correct answer{" "}
              <b>{letters(ref?.gold) || "\u2013"}</b>
            </p>
            <Columns>
              {present.map((m) => {
                const a = rec[m];
                const pick = letters(a?.pred);
                return (
                  <ModelColumn key={m} id={m} title={nameOf(m)}>
                    <p className="m-0 mb-2 text-[13px]">
                      {pick || "no answer"} ·{" "}
                      <span className={a?.correct === undefined ? "" : a.correct ? "hl-good" : "hl-bad"}>
                        {a?.correct === undefined ? "\u2013" : a.correct ? "correct" : "wrong"}
                      </span>
                    </p>
                    <TranscriptBlock head={<><b>{nameOf(m)}</b> · end of answer</>}>
                      {"\u2026"}
                      <Tex text={a?.response_tail ?? ""} />
                    </TranscriptBlock>
                  </ModelColumn>
                );
              })}
            </Columns>
          </section>
        );
      })}
    </div>
  );
}
