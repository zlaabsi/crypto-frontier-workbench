import { createFileRoute, Link } from "@tanstack/react-router";
import { EmptyState } from "@/components/SiteShell";
import { fmt, orderedGenerations } from "@/data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Crypto-Frontier Workbench" },
      { name: "description", content: "Companion workbench for the Crypto-Frontier writeup on post-training Gemma 4 for cryptography." },
      { property: "og:title", content: "Crypto-Frontier Workbench" },
      { property: "og:description", content: "Companion workbench for the Crypto-Frontier writeup on post-training Gemma 4 for cryptography." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});

const tools = [
  { to: "/arena", title: "Trace Arena", text: "Compare model transcripts side by side on the same benchmark items." },
  { to: "/dpo", title: "DPO Explorer", text: "Read sampled preference pairs and see where chosen and rejected diverge." },
  { to: "/builder", title: "Config Builder", text: "Walk through the training stages and their exact Halo commands." },
] as const;

function Home() {
  const gens = orderedGenerations();
  return (
    <div className="page-main">
      <h1 className="page-title">Crypto-Frontier Workbench</h1>
      <p>
        This is the companion of the Crypto-Frontier writeup on post-training a Gemma 4 model for cryptography.
        It lets you inspect the underlying traces, preference pairs and training recipes directly.
      </p>

      <h2 className="section-h2">Tools</h2>
      <ul className="m-0 list-none p-0">
        {tools.map((t) => (
          <li key={t.to} className="border-b border-border py-4">
            <Link to={t.to} className="tc-link font-semibold text-head">{t.title}</Link>
            <p className="m-0 mt-1 text-text-secondary">{t.text}</p>
          </li>
        ))}
      </ul>

      <h2 className="section-h2">Generations</h2>
      {gens.length === 0 ? (
        <EmptyState>No generation results in benchmarks.json.</EmptyState>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Model</th>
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
                    <span className="inline-block mr-2 h-2 w-2 rounded-full align-middle" style={{ background: `var(--c-${g.id})` }} aria-hidden />
                    {fmt(g.name ?? g.id)}
                  </td>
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
    </div>
  );
}
