import type { ReactNode } from "react";
import type { Message } from "@/data";
import { EmptyState } from "./SiteShell";

export interface ParsedArgs { text: string; truncated: boolean }

/** tool_calls[].arguments is a JSON string with one of code / cmd / topic. */
export function parseToolArgs(raw: string | undefined): ParsedArgs {
  if (raw === undefined) return { text: "", truncated: false };
  try {
    const obj: unknown = JSON.parse(raw);
    if (obj && typeof obj === "object") {
      const o = obj as Record<string, unknown>;
      for (const k of ["code", "cmd", "topic"]) {
        const v = o[k];
        if (typeof v === "string") return { text: v, truncated: false };
      }
      return { text: JSON.stringify(obj, null, 2), truncated: false };
    }
    return { text: String(obj), truncated: false };
  } catch {
    return { text: raw, truncated: true };
  }
}

export function TranscriptBlock({ head, children, className }: { head: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`transcript ${className ?? ""}`}>
      <div className="transcript-head">{head}</div>
      <pre className="transcript-body">{children}</pre>
    </div>
  );
}

export function Transcript({ messages }: { messages: Message[] | undefined }) {
  const list = messages ?? [];
  if (list.length === 0) return <EmptyState>No messages.</EmptyState>;
  return (
    <div className="flex flex-col gap-2">
      {list.map((m, i) => (
        <div key={i} className="flex flex-col gap-2">
          {(m.content ?? "") !== "" || (m.tool_calls ?? []).length === 0 ? (
            <TranscriptBlock head={<b>{m.role ?? "message"}</b>}>{m.content || "\u2013"}</TranscriptBlock>
          ) : null}
          {(m.tool_calls ?? []).map((tc, j) => {
            const p = parseToolArgs(tc.arguments);
            return (
              <TranscriptBlock key={j} head={<>{m.role ?? "assistant"} · tool call <b>{tc.name ?? "\u2013"}</b></>}>
                {p.text}
                {p.truncated ? <span className="ph">{"\n\n"}truncated in this sample</span> : null}
              </TranscriptBlock>
            );
          })}
        </div>
      ))}
    </div>
  );
}
