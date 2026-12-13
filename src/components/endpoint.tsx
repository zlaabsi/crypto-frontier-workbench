import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { halo, type Message } from "@/data";

// Endpoint settings live in React state only: never persisted, never logged.
interface EndpointState {
  base: string;
  model: string;
  apiKey: string;
  connected: boolean;
  setBase: (v: string) => void;
  setModel: (v: string) => void;
  setApiKey: (v: string) => void;
  setConnected: (v: boolean) => void;
}

const Ctx = createContext<EndpointState | null>(null);

export function EndpointProvider({ children }: { children: ReactNode }) {
  const [base, setBase] = useState("");
  const [model, setModel] = useState(halo.submitted_model ?? "");
  const [apiKey, setApiKey] = useState("");
  const [connected, setConnected] = useState(false);
  const value = useMemo(
    () => ({
      base, model, apiKey, connected,
      setBase: (v: string) => { setBase(v); setConnected(false); },
      setModel, setApiKey, setConnected,
    }),
    [base, model, apiKey, connected],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useEndpoint(): EndpointState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useEndpoint outside EndpointProvider");
  return v;
}

function root(base: string) {
  return base.trim().replace(/\/+$/, "");
}
function headers(apiKey: string): Record<string, string> {
  const h: Record<string, string> = { "content-type": "application/json" };
  if (apiKey) h["authorization"] = `Bearer ${apiKey}`;
  return h;
}

export async function listModels(ep: EndpointState): Promise<string[]> {
  const res = await fetch(`${root(ep.base)}/v1/models`, { headers: headers(ep.apiKey) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
  const json = (await res.json()) as { data?: { id?: string }[] };
  return (json.data ?? []).map((m) => m.id ?? "").filter(Boolean);
}

export async function chat(ep: EndpointState, messages: Message[]): Promise<string> {
  const res = await fetch(`${root(ep.base)}/v1/chat/completions`, {
    method: "POST",
    headers: headers(ep.apiKey),
    body: JSON.stringify({
      model: ep.model,
      messages: messages.map((m) => ({ role: m.role ?? "user", content: m.content ?? "" })),
      temperature: 0,
      max_tokens: 1024,
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
  const json = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
  return json.choices?.[0]?.message?.content ?? "";
}

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
