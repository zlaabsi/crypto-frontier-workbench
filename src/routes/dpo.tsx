import { createFileRoute } from "@tanstack/react-router";
import { diffLines, diffSentences } from "diff";
import { useMemo, useState } from "react";
import { dpo, fmt, halo, type Message } from "@/data";
import { chat, errorText, useEndpoint } from "@/components/endpoint";
import { LiveReply } from "@/components/arena/EndpointPanel";
import { Seg } from "@/components/Seg";
import { EmptyState } from "@/components/SiteShell";
import { parseToolArgs, Transcript, TranscriptBlock } from "@/components/Transcript";
import { Gloss, GlossaryDetails, GlossScope } from "@/components/Glossary";

export const Route = createFileRoute("/dpo")({
  head: () => ({
    meta: [
      { title: "DPO Explorer · Crypto-Frontier Workbench" },
      { name: "description", content: "Chosen against rejected continuations from a shared prefix, with the White Circle policies." },
      { property: "og:title", content: "DPO Explorer · Crypto-Frontier Workbench" },
      { property: "og:description", content: "Chosen against rejected continuations from a shared prefix, with the White Circle policies." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DpoPage,
});

const DATASET_URL = "https://huggingface.co/datasets/zlaabsi/Crypto-Frontier-Dataset";

function bodyOf(msgs: Message[] | undefined): { text: string; code: boolean } {
  const parts: string[] = [];
  let code = false;
  for (const m of msgs ?? []) {
    if (m.content) parts.push(m.content);
    for (const tc of m.tool_calls ?? []) { code = true; parts.push(parseToolArgs(tc.arguments).text); }
  }
  return { text: parts.join("\n"), code };
}

function DiffView({ chosen, rejected }: { chosen: Message[] | undefined; rejected: Message[] | undefined }) {
  const a = bodyOf(rejected);
  const b = bodyOf(chosen);
  const isCode = a.code || b.code;
  const parts = isCode ? diffLines(a.text, b.text) : diffSentences(a.text, b.text);
  return (
    <TranscriptBlock head={<><b>Diff</b> · by {isCode ? "line" : "sentence"} · <span className="hl-bad">only in Rejected</span> · <span className="hl-good">only in Chosen</span></>}>
      {parts.map((p, i) => (
        <span key={i} className={p.removed ? "hl-bad" : p.added ? "hl-good" : ""}>{p.value}{!isCode && !p.value.endsWith("\n") ? " " : ""}</span>
      ))}
    </TranscriptBlock>
  );
}

function DpoPage() {
  const pairs = dpo.pairs ?? [];
  const cats = Object.entries(dpo.categories ?? {});
  const [cat, setCat] = useState("__all");
  const [view, setView] = useState<"side" | "diff">("side");
  const shown = useMemo(() => pairs.filter((p) => cat === "__all" || p.category === cat), [cat, pairs]);
  const [selIdx, setSelIdx] = useState(pairs[0]?.pair_index);
  const pair = pairs.find((p) => p.pair_index === selIdx);
  const ep = useEndpoint();
  const [live, setLive] = useState<{ idx: number; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const system = pair?.prompt?.filter((m) => m.role === "system") ?? [];
  const rest = pair?.prompt?.filter((m) => m.role !== "system") ?? [];
  const userText = (p: (typeof pairs)[number]) => p.prompt?.find((m) => m.role === "user")?.content ?? "";

  return (
    <div className="page-wide">
      <GlossScope>
        <h1 className="page-title"><Gloss>Causal DPO & White Circle Explorer</Gloss></h1>
        <p className="mt-0 mb-4">
          <Gloss>{`${fmt(dpo.sample_count)} of the ${fmt(dpo.total_pairs)} preference pairs of `}</Gloss>
          <a className="tc-link" href={DATASET_URL}>{fmt(dpo.dataset_repo)}</a>
          <Gloss>. Both continuations start from the same conversation prefix, so each pair isolates one decision. DPO, direct preference optimisation, trains on such pairs; the rejected side of some of them is an episode flagged by a White Circle policy.</Gloss>
        </p>
      </GlossScope>
      {pairs.length === 0 ? (
        <EmptyState>No pairs in dpo_pairs_sample.json.</EmptyState>
      ) : (
        <>
          <div className="mb-4">
            <Seg
              label="Category"
              value={cat}
              onChange={setCat}
              options={[{ value: "__all", label: `All · ${pairs.length}` }, ...cats.map(([k, n]) => ({ value: k, label: `${k} · ${n}` }))]}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
            <div className="list-scroll">
              {shown.map((p) => (
                <button key={p.pair_index} type="button" className="list-item" aria-current={p.pair_index === selIdx} onClick={() => setSelIdx(p.pair_index)}>
                  <span className="text-ink">#{p.pair_index}</span> · {p.category ?? "\u2013"}
                  <br />
                  <span className="meta">{userText(p).slice(0, 80) || "\u2013"}</span>
                </button>
              ))}
            </div>
            {pair ? (
              <div className="flex min-w-0 flex-col gap-4">
                <section>
                  <h3 className="m-0 mb-2 text-[15px] font-semibold">Shared prefix · identical for both · {fmt(pair.shared_prefix_turns)} turns</h3>
                  {system.length > 0 ? (
                    <details className="mb-2">
                      <summary className="text-[13px]">System message</summary>
                      <div className="mt-2"><Transcript messages={system} /></div>
                    </details>
                  ) : null}
                  <Transcript messages={rest} />
                </section>
                <Seg label="Compare view" value={view} onChange={setView} options={[{ value: "side", label: "Side by side" }, { value: "diff", label: "Diff" }]} />
                {view === "side" ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="col-rule" style={{ ["--series" as string]: "var(--c-v4)" }}>
                      <h3 className="m-0 mb-2 text-[15px] font-semibold">Chosen</h3>
                      <Transcript messages={pair.chosen} />
                    </div>
                    <div className="col-rule" style={{ ["--series" as string]: "var(--c-bad)" }}>
                      <h3 className="m-0 mb-2 text-[15px] font-semibold">Rejected</h3>
                      <Transcript messages={pair.rejected} />
                    </div>
                  </div>
                ) : (
                  <DiffView chosen={pair.chosen} rejected={pair.rejected} />
                )}
                {ep.connected ? (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      className="btn self-start"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try { setLive({ idx: pair.pair_index, text: await chat(ep, pair.prompt ?? []) }); }
                        catch (e) { setLive({ idx: pair.pair_index, text: `Error: ${errorText(e)}` }); }
                        setBusy(false);
                      }}
                    >
                      {busy ? "Sending…" : "Send this prefix to my endpoint"}
                    </button>
                    {live && live.idx === pair.pair_index ? <LiveReply text={live.text} /> : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </>
      )}
      <GlossScope>
        <h2 className="section-h2">White Circle policies</h2>
        <p><Gloss>Policies are not attributed to individual pairs in this sample.</Gloss></p>
        {(halo.white_circle_policies ?? []).length === 0 ? <EmptyState>No policies in halo_recipes.json.</EmptyState> : null}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {(halo.white_circle_policies ?? []).map((g, i) => (
            <div key={i}>
              <h3 className="m-0 mb-1 text-[16px] font-semibold">{g.group ?? "\u2013"}</h3>
              <ul className="m-0 pl-5 text-[15px]">
                {(g.policies ?? []).map((p) => <li key={p}>{p}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </GlossScope>
      <GlossaryDetails />
    </div>
  );
}
