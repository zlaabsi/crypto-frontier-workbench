import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "@/components/SiteShell";

export const Route = createFileRoute("/arena")({
  head: () => ({
    meta: [
      { title: "Trace Arena · Crypto-Frontier Workbench" },
      { name: "description", content: "Side-by-side transcripts of base, V3 and V4 on the same tasks." },
      { property: "og:title", content: "Trace Arena · Crypto-Frontier Workbench" },
      { property: "og:description", content: "Side-by-side transcripts of base, V3 and V4 on the same tasks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ArenaPage,
});

function ArenaPage() {
  return (
    <div className="page-wide">
      <h1 className="page-title">Trace Arena</h1>
      <EmptyState>This tool is not built yet.</EmptyState>
    </div>
  );
}
