import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "@/components/SiteShell";

export const Route = createFileRoute("/dpo")({
  head: () => ({
    meta: [
      { title: "DPO Explorer · Crypto-Frontier Workbench" },
      { name: "description", content: "Browse sampled DPO preference pairs, chosen against rejected." },
      { property: "og:title", content: "DPO Explorer · Crypto-Frontier Workbench" },
      { property: "og:description", content: "Browse sampled DPO preference pairs, chosen against rejected." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DpoPage,
});

function DpoPage() {
  return (
    <div className="page-wide">
      <h1 className="page-title">DPO Explorer</h1>
      <EmptyState>This tool is not built yet.</EmptyState>
    </div>
  );
}
