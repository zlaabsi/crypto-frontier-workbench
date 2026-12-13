import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

const WRITEUP = "https://huggingface.co/spaces/zlaabsi/crypto-frontier";

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  useEffect(() => {
    setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
  }, []);
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className="btn"
      aria-label={`Switch to ${next} theme`}
      onClick={() => {
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem("theme", next); } catch { /* storage unavailable */ }
        setTheme(next);
      }}
    >
      {theme === "dark" ? "Light" : "Dark"}
    </button>
  );
}

const navCls = "text-[14px] text-text-secondary border-b border-transparent hover:text-head";
const activeCls = { className: "text-[14px] text-head font-medium border-b border-head" };

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-[var(--wide-width)] flex-wrap items-center gap-x-6 gap-y-2 px-[var(--gap)] py-3 sm:h-[var(--header-height)] sm:flex-nowrap sm:py-0">
        <Link to="/" className="font-semibold text-head text-[15px] whitespace-nowrap">Crypto-Frontier Workbench</Link>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1" aria-label="Main">
          <Link to="/arena" className={navCls} activeProps={activeCls}>Trace Arena</Link>
          <Link to="/dpo" className={navCls} activeProps={activeCls}>DPO Explorer</Link>
          <Link to="/builder" className={navCls} activeProps={activeCls}>Config Builder</Link>
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <a href={WRITEUP} target="_blank" rel="noreferrer" className="tc-link text-[14px]">Writeup</a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto max-w-[var(--wide-width)] px-[var(--gap)] py-6 text-[0.85rem] text-text-secondary">
        <p className="m-0">
          Team lead: <a className="tc-link" href="https://github.com/zlaabsi">@zlaabsi</a>
          {" · "}<a className="tc-link" href={WRITEUP}>Writeup</a>
          {" · "}<a className="tc-link" href="https://huggingface.co/zlaabsi/Gemma-4-26B-A4B-Crypto-Frontier">Model</a>
          {" · "}<a className="tc-link" href="https://huggingface.co/datasets/zlaabsi/Crypto-Frontier-Dataset">Dataset</a>
        </p>
        <p className="m-0 mt-1">Built for the White Circle Halo competition. Every number on this site is read from the JSON files in src/data.</p>
      </div>
    </footer>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="text-text-secondary text-[15px]">{children}</p>;
}
