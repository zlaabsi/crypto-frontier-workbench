import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CryptoBenchSuite } from "@/components/arena/CryptoBench";
import { CtfSuite } from "@/components/arena/Ctf";
import { EndpointPanel } from "@/components/arena/EndpointPanel";
import { McqSuite } from "@/components/arena/Mcq";
import { PqcSuite } from "@/components/arena/Pqc";
import { Seg } from "@/components/Seg";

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

function ArenaPage() {
  const [suite, setSuite] = useState<Suite>("cb");
  return (
    <div className="page-wide">
      <h1 className="page-title">Before / After Trace Arena</h1>
      <div className="mb-6">
        <Seg
          label="Suite"
          value={suite}
          onChange={setSuite}
          options={[
            { value: "pqc", label: "PQC-Frontier" },
            { value: "cb", label: "CryptoBench" },
            { value: "mcq", label: "AICrypto MCQ" },
            { value: "ctf", label: "AICrypto CTF" },
          ]}
        />
      </div>
      {suite === "pqc" ? <PqcSuite /> : suite === "cb" ? <CryptoBenchSuite /> : suite === "mcq" ? <McqSuite /> : <CtfSuite />}
      <EndpointPanel />
    </div>
  );
}
