import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "@/components/SiteShell";

export const Route = createFileRoute("/builder")({
  head: () => ({
    meta: [
      { title: "Config Builder · Crypto-Frontier Workbench" },
      { name: "description", content: "Assemble the Halo training recipe stage by stage." },
      { property: "og:title", content: "Config Builder · Crypto-Frontier Workbench" },
      { property: "og:description", content: "Assemble the Halo training recipe stage by stage." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BuilderPage,
});

function BuilderPage() {
  return (
    <div className="page-wide">
      <h1 className="page-title">Config Builder</h1>
      <EmptyState>This tool is not built yet.</EmptyState>
    </div>
  );
}
