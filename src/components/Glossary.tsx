import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { glossary, type GlossaryEntry } from "@/data";

const TOOLTIP_ID = "glossary-popover";
const VIEWPORT_MARGIN = 12;
const ANCHOR_GAP = 8;

const MATCHERS = glossary.flatMap((entry) =>
  entry.patterns.map((pattern) => ({ entry, regex: new RegExp("\\b(?:" + pattern + ")\\b") })),
);

type MarkedPiece = string | { entry: GlossaryEntry; text: string };

/** Mark the first available occurrence of each term, preferring the longest match at a position. */
export function markGlossaryText(
  text: string,
  used: Set<string> | Map<string, string>,
  owner = "",
): MarkedPiece[] {
  const local = new Set<string>();
  const taken = (id: string) => local.has(id) || (used instanceof Map ? used.has(id) && used.get(id) !== owner : used.has(id));
  const claim = (id: string) => { local.add(id); if (used instanceof Map) used.set(id, owner); else used.add(id); };
  const pieces: MarkedPiece[] = [];
  let offset = 0;

  while (offset < text.length) {
    const remaining = text.slice(offset);
    let best: { entry: GlossaryEntry; start: number; end: number } | undefined;

    for (const { entry, regex } of MATCHERS) {
      if (taken(entry.id)) continue;
      const match = regex.exec(remaining);
      if (!match || match[0].length === 0) continue;
      const start = offset + match.index;
      const end = start + match[0].length;
      if (!best || start < best.start || (start === best.start && end > best.end)) {
        best = { entry, start, end };
      }
    }

    if (!best) break;
    if (best.start > offset) pieces.push(text.slice(offset, best.start));
    pieces.push({ entry: best.entry, text: text.slice(best.start, best.end) });
    claim(best.entry.id);
    offset = best.end;
  }

  if (offset < text.length) pieces.push(text.slice(offset));
  return pieces;
}

/** id -> owner (the useId of the Gloss that marked it); owner ids make marking idempotent under StrictMode re-renders. */
type ScopeValue = { used: Map<string, string> };
const ScopeContext = createContext<ScopeValue | null>(null);

/**
 * One scope = one page: each term is marked once, at its first occurrence in render (document) order.
 * `inherit` seeds the set from the parent scope at creation; `resetKey` starts a fresh copy when it changes.
 */
export function GlossScope({ children, inherit = false, resetKey }: { children: ReactNode; inherit?: boolean; resetKey?: string | number }) {
  const parent = useContext(ScopeContext);
  const value = useMemo<ScopeValue>(
    () => ({ used: inherit && parent ? new Map(parent.used) : new Map() }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resetKey, inherit, parent],
  );
  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>;
}

type ActiveTerm = {
  key: string;
  entry: GlossaryEntry;
  anchor: HTMLButtonElement;
  pinned: boolean;
};

type PopoverValue = {
  active: ActiveTerm | null;
  show: (key: string, entry: GlossaryEntry, anchor: HTMLButtonElement) => void;
  pin: (key: string, entry: GlossaryEntry, anchor: HTMLButtonElement) => void;
  hide: (key: string) => void;
  close: (key?: string) => void;
};

const PopoverContext = createContext<PopoverValue | null>(null);

function GlossaryPopover({ active }: { active: ActiveTerm }) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const update = () => {
      const popover = ref.current;
      if (!popover || !active.anchor.isConnected) return;
      const anchor = active.anchor.getBoundingClientRect();
      const width = popover.offsetWidth;
      const height = popover.offsetHeight;
      const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
      const left = Math.min(
        maxLeft,
        Math.max(VIEWPORT_MARGIN, anchor.left + anchor.width / 2 - width / 2),
      );
      const below = anchor.bottom + ANCHOR_GAP;
      const top = below + height <= window.innerHeight - VIEWPORT_MARGIN
        ? below
        : Math.max(VIEWPORT_MARGIN, anchor.top - ANCHOR_GAP - height);
      setPosition({ left, top });
    };

    setPosition(null);
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [active]);

  return createPortal(
    <div
      ref={ref}
      id={TOOLTIP_ID}
      role="tooltip"
      className="gl-popover"
      data-pinned={active.pinned}
      style={{
        left: position?.left ?? VIEWPORT_MARGIN,
        top: position?.top ?? VIEWPORT_MARGIN,
        visibility: position ? "visible" : "hidden",
      }}
    >
      <strong className="gl-popover-term">{active.entry.term}</strong>
      {active.entry.definition}
    </div>,
    document.body,
  );
}

export function GlossaryProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<ActiveTerm | null>(null);

  const show = useCallback((key: string, entry: GlossaryEntry, anchor: HTMLButtonElement) => {
    setActive((current) => current?.pinned && current.key !== key ? current : { key, entry, anchor, pinned: false });
  }, []);
  const pin = useCallback((key: string, entry: GlossaryEntry, anchor: HTMLButtonElement) => {
    setActive({ key, entry, anchor, pinned: true });
  }, []);
  const hide = useCallback((key: string) => {
    setActive((current) => current?.key === key && !current.pinned ? null : current);
  }, []);
  const close = useCallback((key?: string) => {
    setActive((current) => !key || current?.key === key ? null : current);
  }, []);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (active.anchor.contains(target)) return;
      if (document.getElementById(TOOLTIP_ID)?.contains(target)) return;
      setActive(null);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [active]);

  const value = useMemo(() => ({ active, show, pin, hide, close }), [active, show, pin, hide, close]);
  return (
    <PopoverContext.Provider value={value}>
      {children}
      {active ? <GlossaryPopover active={active} /> : null}
    </PopoverContext.Provider>
  );
}

function Term({ entry, text }: { entry: GlossaryEntry; text: string }) {
  const key = useId();
  const popover = useContext(PopoverContext);
  const isActive = popover?.active?.key === key;

  useEffect(() => () => popover?.close(key), [key, popover?.close]);

  const onClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    popover?.pin(key, entry, event.currentTarget);
  };

  return (
    <button
      type="button"
      className="gl-term"
      data-glossary-term={entry.id}
      aria-describedby={isActive ? TOOLTIP_ID : undefined}
      onMouseEnter={(event) => popover?.show(key, entry, event.currentTarget)}
      onMouseLeave={() => popover?.hide(key)}
      onFocus={(event) => popover?.show(key, entry, event.currentTarget)}
      onBlur={() => popover?.hide(key)}
      onClick={onClick}
    >
      {text}
    </button>
  );
}

export function Gloss({ children }: { children: string }) {
  const scope = useContext(ScopeContext);
  const fallback = useRef(new Map<string, string>());
  const owner = useId();
  const cache = useRef<{ source: string; scope: ScopeValue | null; pieces: MarkedPiece[] } | null>(null);

  if (!cache.current || cache.current.source !== children || cache.current.scope !== scope) {
    cache.current = {
      source: children,
      scope,
      pieces: markGlossaryText(children, scope?.used ?? fallback.current, owner),
    };
  }

  return cache.current.pieces.map((piece, index) =>
    typeof piece === "string"
      ? piece
      : <Term key={`${piece.entry.id}-${index}`} entry={piece.entry} text={piece.text} />,
  );
}

export function GlossaryDetails() {
  const entries = useMemo(() => [...glossary].sort((a, b) => a.term.localeCompare(b.term)), []);
  return (
    <details className="figure-stage glossary-details mt-10 p-4">
      <summary className="font-semibold text-head">Glossary · show the {glossary.length} terms</summary>
      <dl className="glossary-entries">
        {entries.map((entry) => (
          <div className="glossary-entry" id={`gl-${entry.id}`} key={entry.id}>
            <dt>{entry.term}</dt>
            <dd>{entry.definition}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
