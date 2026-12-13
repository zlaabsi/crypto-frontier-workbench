import { createFileRoute } from "@tanstack/react-router";
import { AbSection } from "@/components/builder/AbChart";
import { AblationExplorer } from "@/components/builder/Ablations";
import { ConfigBuilder } from "@/components/builder/ConfigBuilder";
import { Gloss, GlossaryDetails, GlossScope } from "@/components/Glossary";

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
      <GlossScope>
        <h1 className="page-title"><Gloss>Halo MoE & Soup Config Builder</Gloss></h1>
        <p className="mt-0" style={{ marginBottom: "var(--content-gap)" }}>
          <Gloss>Every point of the first chart is a checkpoint that was evaluated, placed by its expert drift share: the model is a mixture of experts, and only the first fine-tuning stage trains them. The second section compares two reinforcement-learning runs, with and without White Circle in the reward. The third gives the command of each training stage: SFT, DPO, and the weight soups that average two checkpoints.</Gloss>
        </p>
      </GlossScope>
      <GlossScope>
        <h2 className="section-h2">Ablation explorer</h2>
        <AblationExplorer />
      </GlossScope>
      <GlossScope>
        <h2 className="section-h2">Reward-hacking A/B</h2>
        <AbSection />
      </GlossScope>
      <GlossScope>
        <h2 className="section-h2">Config builder</h2>
        <ConfigBuilder />
      </GlossScope>
      <GlossaryDetails />
    </div>
  );
}
