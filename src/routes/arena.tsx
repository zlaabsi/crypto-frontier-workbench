import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CryptoBenchSuite } from "@/components/arena/CryptoBench";
import { CtfSuite } from "@/components/arena/Ctf";
import { EndpointPanel } from "@/components/arena/EndpointPanel";
import { McqSuite } from "@/components/arena/Mcq";
import { PqcSuite } from "@/components/arena/Pqc";
import { Seg } from "@/components/Seg";
import { Gloss, GlossaryDetails, GlossScope } from "@/components/Glossary";

export const Route = createFileRoute("/arena")({
  head: () => ({
    meta: [
      { title: "Trace Arena · Crypto-Frontier Workbench" },
      { name: "description", content: "Before and after: Base, V1–V4 answers side by side on PQC-Frontier, CryptoBench and AICrypto." },
      { property: "og:title", content: "Trace Arena · Crypto-Frontier Workbench" },
      { property: "og:description", content: "Before and after: Base, V1–V4 answers side by side on PQC-Frontier, CryptoBench and AICrypto." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ArenaPage,
});

type Suite = "pqc" | "cb" | "mcq" | "ctf";

const SUITE_LINES: Record<Suite, string> = {
  pqc: "PQC-Frontier: tasks of post-quantum cryptography in three families, T1, T3 and T4, each run with three seeds.",
  cb: "CryptoBench: Python snippets to label as vulnerable or safe, each tagged with a CWE; a false alarm is safe code flagged as vulnerable.",
  mcq: "AICrypto MCQ: the exam, multiple-choice questions on cryptography.",
  ctf: "AICrypto CTF: capture-the-flag challenges solved by running code in a sandbox, within eight turns.",
};

function ArenaPage() {
  const [suite, setSuite] = useState<Suite>("cb");
  const [suiteChanged, setSuiteChanged] = useState(false);
  return (
    <div className="page-wide" data-reveal-fast={suiteChanged ? "true" : undefined}>
      <GlossScope>
      <h1 className="page-title"><Gloss>Before / After Trace Arena</Gloss></h1>
      <p className="mt-0" style={{ marginBottom: "var(--content-gap)" }}>
        <Gloss>Base is the model as Google released it; V1 to V4 are the checkpoints saved at the end of each generation of post-training. Each suite below is a fixed set of test items.</Gloss>
      </p>
      <div className="mb-6">
        <Seg
          label="Suite"
          value={suite}
          onChange={(next) => { setSuiteChanged(true); setSuite(next); }}
          options={[
            { value: "pqc", label: "PQC-Frontier" },
            { value: "cb", label: "CryptoBench" },
            { value: "mcq", label: "AICrypto MCQ" },
            { value: "ctf", label: "AICrypto CTF" },
          ]}
        />
      </div>
      <GlossScope inherit resetKey={suite}>
        <p className="-mt-4 mb-6" style={{ fontSize: 13, color: "var(--ol-muted)", lineHeight: 1.5 }}>
          <Gloss>{SUITE_LINES[suite]}</Gloss>
        </p>
        {suite === "pqc" ? <PqcSuite /> : suite === "cb" ? <CryptoBenchSuite /> : suite === "mcq" ? <McqSuite /> : <CtfSuite />}
        <EndpointPanel />
      </GlossScope>
      </GlossScope>
      <GlossaryDetails />
    </div>
  );
}
