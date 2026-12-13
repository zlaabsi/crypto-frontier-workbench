import { useEffect, useRef, useState } from "react";

type Theme = "light" | "dark";
const read = (): Theme => (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");

function useTheme(): [Theme | null, () => void] {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    setTheme(read());
    const mo = new MutationObserver(() => setTheme(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  const toggle = () => {
    const next: Theme = read() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch { /* storage unavailable */ }
  };
  return [theme, toggle];
}

function ThemeIcon({ theme, size }: { theme: Theme | null; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {theme === "dark" ? (
        <>
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </>
      ) : (
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      )}
    </svg>
  );
}

export function HeaderThemeToggle() {
  const [theme, toggle] = useTheme();
  return (
    <button type="button" id="header-theme-toggle" className="icon-toggle" aria-label="Toggle theme" title="Toggle theme" onClick={toggle}>
      <ThemeIcon theme={theme} size={18} />
    </button>
  );
}

export function FloatingControls() {
  const [theme, toggle] = useTheme();
  const [headerHidden, setHeaderHidden] = useState(false);
  const [pastTop, setPastTop] = useState(false);
  const [scrollHide, setScrollHide] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    const el = document.getElementById("header-theme-toggle");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHeaderHidden(!(e?.isIntersecting ?? true)));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    last.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setPastTop(y > 800);
      const d = y - last.current;
      if (Math.abs(d) < 6) return;
      const narrow = window.matchMedia("(max-width: 768px)").matches;
      setScrollHide(narrow && d > 0 && y > 200);
      last.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <button
        type="button"
        className="float-toggle"
        data-visible={headerHidden && !scrollHide}
        aria-label="Toggle theme"
        title="Toggle theme"
        onClick={toggle}
      >
        <ThemeIcon theme={theme} size={16} />
      </button>
      <a
        href="#top"
        className="top-link"
        data-visible={pastTop && !scrollHide}
        aria-label="go to top"
        title="Go to Top"
        onClick={(e) => {
          e.preventDefault();
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        }}
      >
        <svg viewBox="0 0 12 6" fill="currentColor" aria-hidden="true"><path d="M12 6H0l6-6z" /></svg>
      </a>
    </>
  );
}
