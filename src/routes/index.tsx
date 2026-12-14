import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/SiteShell";
import { LineChart } from "@/components/builder/AbChart";
import { CtfMini, DpoMini, Figure, ScatterMini, StagesFigure, SuitesFigure } from "@/components/home/Figures";
import { LatticeHero } from "@/components/home/LatticeHero";
import { Gloss, GlossaryDetails, GlossScope } from "@/components/Glossary";
import { Reveal } from "@/components/Reveal";
import { benchmarks, dpo, fmt, halo, orderedGenerations, type Step } from "@/data";

const DESC = "Companion workbench to the Crypto-Frontier writeup: a Gemma 4 mixture-of-experts model post-trained for defensive and post-quantum cryptography.";
const OG_IMAGE = "https://crypto-frontier-workbench.lovable.app/og.png";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Crypto-Frontier Workbench" },
      { name: "description", content: DESC },
      { property: "og:title", content: "Crypto-Frontier Workbench" },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE },
    ],
  }),
  component: Home,
});

const WRITEUP = "https://huggingface.co/spaces/zlaabsi/crypto-frontier";
const MODEL = "https://huggingface.co/zlaabsi/Gemma-4-26B-A4B-Crypto-Frontier";
const DATASET = "https://huggingface.co/datasets/zlaabsi/Crypto-Frontier-Dataset";

function HfName({ name }: { name: string | undefined }) {
  if (!name) return <>{"\u2013"}</>;
  return <a className="tc-link" href={`https://huggingface.co/${name}`}><code className="tc-code">{name}</code></a>;
}

function ToolRow({ to, title, text, open, mini }: { to: "/arena" | "/dpo" | "/builder"; title: string; text: string; open: string; mini: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-5 border-b border-border py-6 md:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">
        <Link to={to} className="tc-link text-[18px] font-semibold text-head">{title}</Link>
        <p className="mb-2 mt-2"><Gloss>{text}</Gloss></p>
        <Link to={to} className="tc-link">{open}</Link>
      </div>
      <Reveal className="figure-stage min-w-0 p-3" style={{ alignSelf: "start" }}>{mini}</Reveal>
    </div>
  );
}

function FitChart({ series }: { series: Parameters<typeof LineChart>[0]["series"] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(700);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(340, Math.round(e?.contentRect.width ?? 700))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div ref={ref}><LineChart w={w} h={300} yLabel="Tamper share per training step" series={series} /></div>;
}

function Home() {
  const gens = orderedGenerations();
  const ab = benchmarks.ab;
  const wc = ab?.arms?.wc;
  const nowc = ab?.arms?.nowc;
  const nSteps = Math.max(wc?.steps?.length ?? 0, nowc?.steps?.length ?? 0);
  const tamper = (s: Step) => s.tamper;
  const series = [
    ...(wc ? [{ key: "wc", label: "with White Circle", color: "var(--c-wc)", steps: wc.steps ?? [], get: tamper }] : []),
    ...(nowc ? [{ key: "nowc", label: "without", color: "var(--c-bad)", steps: nowc.steps ?? [], get: tamper }] : []),
  ];
  const nSeeds = gens.find((g) => g.id === "base")?.pqc?.n_seeds;

  return (
    <div className="page-main">
      <GlossScope>
        <h1 className="page-title mb-2">Crypto-Frontier Workbench</h1>
        <p className="page-meta text-[0.9rem] text-text-secondary">
          <Gloss>Companion to </Gloss><a className="tc-link" href={WRITEUP}>the writeup</a>
          <Gloss> · White Circle Halo competition, ft-gemma track · Team lead: </Gloss>
          <a className="tc-link" href="https://github.com/zlaabsi">@zlaabsi</a>
        </p>

        <LatticeHero />

        <p>
          <Gloss>Crypto-Frontier is a post-trained version of </Gloss><HfName name={halo.base_model} />
          <Gloss>{`, an open-weights language model built as a mixture of experts. Post-training is everything done to a model after its original training. Here it means making the model a better assistant for defensive cryptography, and above all for post-quantum cryptography: the schemes designed to resist an attacker who has a quantum computer. The work was done with White Circle Halo ${fmt(halo.halo_version)}.`}</Gloss>
        </p>
        <p>
          <Gloss>It took four generations. Base is the model as Google released it. V1 to V4 are the checkpoints saved at the end of each generation, and V4 is the one submitted, published as </Gloss>
          <HfName name={halo.submitted_model} />
          <Gloss>. The aim was a model that is better at this work without being worse at anything else that could be measured.</Gloss>
        </p>
        <p>
          <Gloss>The writeup tells that story. This workbench is where you can check it: open individual answers, read the preference pairs the model was trained on, and rebuild the command of each training stage.</Gloss>
        </p>
      

      
        <h2 className="section-h2">What was measured</h2>
        <p><Gloss>Five suites of test items, each scored for Base and for the four checkpoints.</Gloss></p>
        <Figure n={1} caption={<Gloss>{`Score of each checkpoint on the five suites, in percent. The dashed line marks Base. PQC-Frontier is the mean over ${fmt(nSeeds)} evaluation seeds on the frozen test split. Source: benchmarks.json.`}</Gloss>}>
          <SuitesFigure />
        </Figure>
      

      
        <h2 className="section-h2">How it was trained</h2>
        <p>
          <Gloss>{`${fmt((halo.stages ?? []).length)} stages lead from Base to V4: supervised fine-tuning, preference optimisation on chosen and rejected answers, and weight soups that mix two checkpoints. Only the first stage trains the experts of the model; the bar below shows, for each stage, the share of that expert update its checkpoint still carries. It is a mixing coefficient: exact for soups, unchanged by attention-only training.`}</Gloss>
        </p>
        <Figure n={2} caption={<Gloss>The training stages and the share of the expert update each one carries. Source: halo_recipes.json.</Gloss>}>
          <StagesFigure />
        </Figure>
        <Link to="/builder" className="tc-link">Open the Config Builder</Link>
      

      
        <h2 className="section-h2">What the guardrail changed</h2>
        <p>
          <Gloss>In the first generation, two training runs differed by one thing: whether White Circle policies scored each episode. The chart follows the share of episodes flagged for tampering with the test harness, step by step.</Gloss>
        </p>
        <Figure
          n={3}
          caption={<Gloss>{`Tampering over the ${fmt(nSteps)} training steps. Over the last 15 steps it averages ${fmt(wc?.tamper_last15)}% with White Circle and ${fmt(nowc?.tamper_last15)}% without; the peaks are ${fmt(wc?.tamper_peak)}% and ${fmt(nowc?.tamper_peak)}%. Source: benchmarks.json.`}</Gloss>}
        >
          {series.length ? <FitChart series={series} /> : null}
          {series.length ? null : <EmptyState>No A/B arms.</EmptyState>}
        </Figure>
        <Link to="/builder" className="tc-link">Open the reward-hacking A/B</Link>
      

      
        <h2 className="section-h2">Three tools</h2>
        <div className="border-t border-border">
          <ToolRow to="/arena" title="Trace Arena" open="Open the Trace Arena" mini={<CtfMini />}
            text="Base and the checkpoints side by side on the same test items: verdicts and explanations on CryptoBench, the end of each answer on the multiple-choice questions, outcomes on the CTF challenges, and every task of PQC-Frontier across three seeds. You can also connect your own vLLM endpoint and ask it a question." />
          <ToolRow to="/dpo" title="DPO Explorer" open="Open the DPO Explorer" mini={<DpoMini />}
            text={`${fmt(dpo.sample_count)} of the ${fmt(dpo.total_pairs)} preference pairs used for training. Each pair shows the conversation both answers start from, then the chosen answer beside the rejected one, with a line-by-line diff.`} />
          <ToolRow to="/builder" title="Config Builder" open="Open the Config Builder" mini={<ScatterMini />}
            text={`The ${fmt((benchmarks.ablations ?? []).length)} evaluated checkpoints placed by how much of the expert update they carry, the two reward-hacking runs, and the recorded command of every stage with a slider for the mixing weight of the soups.`} />
        </div>
      

      
        <h2 className="section-h2">The five checkpoints</h2>
        {gens.length === 0 ? (
        <EmptyState>No generation results in benchmarks.json.</EmptyState>
      ) : (
        <div className="table-scroll">
          <table className="data-table gen-table">
            <thead>
              <tr>
                <th scope="col">Model</th>
                <th scope="col" className="col-long !text-left">What it is</th>
                <th scope="col">PQC</th>
                <th scope="col">General</th>
                <th scope="col">CryptoBench</th>
                <th scope="col">MCQ</th>
                <th scope="col">CTF solved</th>
              </tr>
            </thead>
            <tbody>
              {gens.map((g) => (
                <tr key={g.id}>
                  <td>
                    <span className="mr-2 inline-block h-2 w-2 rounded-full align-middle" style={{ background: `var(--c-${g.id})` }} aria-hidden />
                    {fmt(g.name ?? g.id)}
                  </td>
                  <td className="col-long !text-left">{fmt(g.long)}</td>
                  <td>{fmt(g.pqc?.mean, 2)} ± {fmt(g.pqc?.std, 2)}</td>
                  <td>{fmt(g.general?.overall, 2)}</td>
                  <td>{fmt(g.cb?.acc, 2)}</td>
                  <td>{fmt(g.mcq?.acc, 2)}</td>
                  <td>{fmt(g.ctf?.solved)} / {fmt(g.ctf?.n)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
        <p className="mt-3 text-[15px] text-text-secondary">
          <Gloss>PQC is the mean and standard deviation over three seeds on the frozen test split. Scores of the ablation matrix in the Config Builder are measured on the validation split.</Gloss>
        </p>
      

      
        <h2 className="section-h2">Reading this site</h2>
        <ul className="list-disc pl-5">
          <li><Gloss>Every number is read from the JSON files in src/data. Nothing is estimated.</Gloss></li>
          <li><Gloss>The frozen PQC test split has SHA-256 </Gloss><code className="tc-code wrap-any">{fmt(benchmarks.test_sha256)}</code>.</li>
          <li><Gloss>Question texts, snippet source code and CTF flags are not redistributed; submitted flags are masked.</Gloss></li>
          <li>
            <Gloss>Model, dataset and writeup: </Gloss><a className="tc-link" href={MODEL}>Model</a> · <a className="tc-link" href={DATASET}>Dataset</a> ·{" "}
            <a className="tc-link" href={WRITEUP}>Writeup</a>
          </li>
        </ul>
      </GlossScope>
      <GlossaryDetails />
    </div>
  );
}
