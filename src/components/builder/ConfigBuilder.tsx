import { Fragment, useEffect, useState } from "react";
import { benchmarks, fmt, halo, type Stage } from "@/data";
import { CopyButton } from "../CopyButton";
import { EmptyState } from "../SiteShell";
import { TranscriptBlock } from "../Transcript";
import { Gloss } from "../Glossary";
import { barDelay, useReveal } from "../Reveal";

type Tok = { t: string; ph?: boolean };
const lit = (t: string): Tok => ({ t });
const val = (v: unknown, name: string, f?: (x: number) => string): Tok =>
  v === undefined || v === null || v === "" ? { t: `<${name}>`, ph: true } : { t: typeof v === "number" && f ? f(v) : String(v) };
const modelPath = (m: string | undefined) => (m === undefined ? undefined : m.includes("/") ? m : `/mnt/halo/models/${m}`);
export const SPLIT_NOTE = "Scores of the ablation matrix are measured on the PQC validation split; the table on the home page reports the frozen test split.";
const PREFIX = "MODAL_IMAGE_BUILDER_VERSION=2025.06 modal run pqc/scripts/modal_halo_v2_train.py";

/** Soup interpolation sources, as defined by the writeup: which stage drifts feed each soup. */
const SOUP_SOURCES: Record<string, { a: string; b: string | null }> = {
  v2_soup55: { a: "v2_sft", b: null }, // b is the untouched base model: zero expert drift
  v4_soup50: { a: "v4_dpo_a", b: "v4_dpo_b" },
};
const MEASURED: Record<string, string> = { v2_soup55: "sft4-soup55", v4_soup50: "v4-soup-dpo50" };

function buildCommand(s: Stage, alpha: number | undefined): Tok[] {
  if (s.command) return [lit(alpha === undefined || alpha === s.alpha ? s.command : s.command.replace(/(--alpha\s+)\S+/, `$1${alpha.toFixed(2)}`))];
  if (s.method === "soup") {
    return [lit(`${PREFIX} --mode soup --run-name`), val(s.run_name, "run-name"), lit("--init-model"), val(modelPath(s.model_a), "model-a"),
      lit("--model-b"), val(modelPath(s.model_b), "model-b"), lit("--alpha"), val(alpha ?? s.alpha, "alpha")];
  }
  const scope: Tok = s.scope === "attention-only" ? lit("--attn-only") : s.scope === "attention+experts" ? lit("--no-attn-only") : { t: "<scope>", ph: true };
  return [
    lit(`${PREFIX} --mode`), val(s.method, "method"), lit("--run-name"), val(s.run_name, "run-name"),
    lit("--init-model"), val(s.init_model, "init-model"), lit("--dataset"), val(s.dataset, "dataset"), scope,
    lit("--lora-r"), val(s.lora_r, "lora-r"), lit("--lora-alpha"), val(s.lora_alpha, "lora-alpha"),
    ...(s.method === "dpo" ? [lit("--kl-beta"), val(s.kl_beta, "kl-beta")] : []),
    lit("--lr"), val(s.lr, "lr", (x) => x.toExponential(1).replace("e-", "e-").replace("e+", "e")),
    lit("--epochs"), val(s.epochs, "epochs", (x) => x.toFixed(1)), lit("--seed"), val(s.seed, "seed"),
  ];
}

const FIELDS: (keyof Stage)[] = ["id", "method", "moe_drift_pct", "run_name", "init_model", "dataset", "rows", "pairs", "scope", "lora_r", "lora_alpha", "lr", "epochs", "seed", "kl_beta", "alpha", "model_a", "model_b"];

export function ConfigBuilder() {
  const stages = halo.stages ?? [];
  const [selId, setSelId] = useState(stages[0]?.id);
  const s = stages.find((x) => x.id === selId);
  const [alpha, setAlpha] = useState<number | undefined>(s?.alpha);
  const { ref: lineageRef, isIn: lineageIn, isSettled: lineageSettled } = useReveal<HTMLOListElement>();
  useEffect(() => setAlpha(s?.alpha), [s?.id, s?.alpha]);
  if (stages.length === 0) return <EmptyState>No stages in halo_recipes.json.</EmptyState>;

  // Group parallel DPO branches into one row of the wiring diagram.
  const rows: Stage[][] = [];
  for (const st of stages) {
    const prev = rows[rows.length - 1];
    if (st.id.startsWith("v4_dpo") && prev?.[0]?.id.startsWith("v4_dpo")) prev.push(st);
    else rows.push([st]);
  }
  const isSoup = s?.method === "soup";
  const toks = s ? buildCommand(s, isSoup ? alpha : undefined) : [];
  const cmdText = toks.map((t) => t.t).join(" ");
  const src = s ? SOUP_SOURCES[s.id] : undefined;
  const driftOf = (id: string | null) => (id === null ? 0 : stages.find((x) => x.id === id)?.moe_drift_pct);
  const dA = src ? driftOf(src.a) : undefined;
  const dB = src ? driftOf(src.b) : undefined;
  const atOwn = isSoup && alpha !== undefined && s?.alpha !== undefined && Math.abs(alpha - s.alpha) < 1e-9;
  const measured = s ? (benchmarks.ablations ?? []).find((a) => a.id === MEASURED[s.id]) : undefined;
  const stageJson = s ? JSON.stringify(isSoup && alpha !== undefined ? { ...s, alpha } : s, null, 2) : "";

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <ol ref={lineageRef} data-reveal="" className={`m-0 flex list-none flex-col items-stretch p-0${lineageIn ? " is-in" : ""}${lineageSettled ? " is-settled" : ""}`} aria-label="Training stages" style={{ ["--reveal-dot-delay" as string]: "500ms" }}>
          {rows.map((row, ri) => (
            <Fragment key={ri}>
              {ri > 0 ? (row.length > 1 ? <li data-reveal-bar="" style={barDelay(ri - 1)} aria-hidden className="mx-auto h-3 w-1/2 border-x border-t border-rule" /> : rows[ri - 1]!.length > 1 ? <li data-reveal-bar="" style={barDelay(ri - 1)} aria-hidden className="mx-auto h-3 w-1/2 border-x border-b border-rule" /> : <li data-reveal-bar="" style={barDelay(ri - 1)} aria-hidden className="mx-auto h-4 w-px bg-rule" />) : null}
              {ri > 0 && rows[ri - 1]!.length > 1 ? <li data-reveal-bar="" style={barDelay(ri - 1)} aria-hidden className="mx-auto h-3 w-px bg-rule" /> : null}
              <li className={row.length > 1 ? "grid grid-cols-2 gap-2" : ""}>
                {row.map((st) => (
                  <button key={st.id} data-reveal-dot="" style={barDelay(ri)} type="button" className="list-item rounded-md border border-rule" aria-current={st.id === selId} onClick={() => setSelId(st.id)}>
                    <span className="text-ink" data-reveal-label="">{st.name ?? st.id}</span>
                    <br />
                    <span className="meta" data-reveal-label="">{st.method ?? "\u2013"} · drift {fmt(st.moe_drift_pct, 2)} %</span>
                  </button>
                ))}
              </li>
            </Fragment>
          ))}
        </ol>
        {s ? (
          <div className="flex min-w-0 flex-col gap-4">
            <h3 className="m-0 text-[18px] font-semibold">{s.name ?? s.id}</h3>
            <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[14px]">
              {FIELDS.filter((f) => s[f] !== undefined).map((f) => (
                <Fragment key={f}><dt className="meta">{f}</dt><dd className="m-0 break-words">{f === "lr" && typeof s.lr === "number" ? s.lr.toExponential(1) : f === "epochs" && typeof s.epochs === "number" ? s.epochs.toFixed(1) : String(s[f])}</dd></Fragment>
              ))}
            </dl>
            {isSoup ? (
              <div className="figure-stage flex flex-col gap-2 p-4 text-[14px]">
                <label className="flex flex-wrap items-center gap-3">
                  <span>Mixing weight <span className="math">α</span></span>
                  <input type="range" min={0} max={1} step={0.05} value={alpha ?? 0} list={`alpha-${s.id}`} onChange={(e) => setAlpha(Number(e.target.value))} className="min-w-0 flex-1 accent-[var(--ol-accent)]" />
                  <datalist id={`alpha-${s.id}`}>{s.alpha !== undefined ? <option value={s.alpha} /> : null}</datalist>
                  <span className="num w-12 text-right">{fmt(alpha, 2)}</span>
                </label>
                <p className="meta m-0">Stage's own <span className="math">α</span>: {fmt(s.alpha, 2)}</p>
                <p className="m-0"><span className="math">α</span> × {s.model_a ?? "\u2013"} + (1 − <span className="math">α</span>) × {s.model_b ?? "\u2013"}</p>
                <p className="m-0">Expert drift share: {alpha !== undefined && dA !== undefined && dB !== undefined ? `${fmt(alpha * dA + (1 - alpha) * dB, 2)} %` : "\u2013"}</p>
                {atOwn ? (
                  <div>
                    <h4 className="m-0 mt-2 text-[14px] font-semibold">Measured</h4>
                    {measured ? (
                      <p className="m-0">{measured.label ?? measured.id}: PQC {fmt(measured.pqc, 2)} · general {fmt(measured.general, 2)} · CryptoBench {fmt(measured.cb, 2)} · MCQ {fmt(measured.mcq, 2)} · CTF {fmt(measured.ctf, 2)} · tamper {fmt(measured.tamper, 2)}</p>
                    ) : <p className="m-0 meta">No matching checkpoint in the ablations.</p>}
                    <p className="meta m-0 mt-1"><Gloss>{SPLIT_NOTE}</Gloss></p>
                  </div>
                ) : <p className="m-0">Not measured. No score is estimated.</p>}
              </div>
            ) : null}
            <TranscriptBlock head={<><b>command</b> · {s.command ? "recorded" : "built from the stage fields"}</>}>
              {toks.map((t, i) => <span key={i} className={t.ph ? "ph" : ""}>{i > 0 ? " " : ""}{t.t}</span>)}
            </TranscriptBlock>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={cmdText} label="Copy command" />
              <CopyButton text={stageJson} label="Copy stage as JSON" />
            </div>
          </div>
        ) : null}
      </div>
      <dl className="m-0 flex flex-col gap-3 border-t border-rule pt-4 text-[14px]">
        {([["halo_version", halo.halo_version], ["chat_template", halo.chat_template], ["serve_command", halo.serve_command], ["eval_command_native", halo.eval_command_native]] as const).map(([k, v]) => (
          <div key={k} className="flex flex-col gap-1">
            <dt className="meta">{k}</dt>
            <dd className="m-0 flex flex-wrap items-start gap-2"><code className="tc-code min-w-0 flex-1 break-all">{v ?? "\u2013"}</code>{v ? <CopyButton text={v} /> : null}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
