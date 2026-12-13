import { createFileRoute } from "@tanstack/react-router";
import { AbSection } from "@/components/builder/AbChart";
import { AblationExplorer } from "@/components/builder/Ablations";
import { ConfigBuilder } from "@/components/builder/ConfigBuilder";

export const Route = createFileRoute("/builder")({
  head: () => ({
    meta: [
      { title: "Config Builder · Crypto-Frontier Workbench" },
      { name: "description", content: "Ablations against MoE drift, the White Circle reward-hacking A/B, and the Halo stage commands." },
      { property: "og:title", content: "Config Builder · Crypto-Frontier Workbench" },
      { property: "og:description", content: "Ablations against MoE drift, the White Circle reward-hacking A/B, and the Halo stage commands." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BuilderPage,
});

function BuilderPage() {
  return (
    <div className="page-wide">
      <h1 className="page-title">Halo MoE & Soup Config Builder</h1>
      <h2 className="section-h2">Ablation explorer</h2>
      <AblationExplorer />
      <h2 className="section-h2">Reward-hacking A/B</h2>
      <AbSection />
      <h2 className="section-h2">Config builder</h2>
      <ConfigBuilder />
    </div>
  );
}
