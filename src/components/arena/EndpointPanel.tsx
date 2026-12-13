import { useState } from "react";
import { halo } from "@/data";
import { CopyButton } from "../CopyButton";
import { chat, errorText, listModels, useEndpoint } from "../endpoint";
import { TranscriptBlock } from "../Transcript";
import { Gloss } from "../Glossary";

export function LiveReply({ text }: { text: string }) {
  return <TranscriptBlock head={<b>Live · your endpoint</b>}>{text || "\u2013"}</TranscriptBlock>;
}

export function EndpointPanel() {
  const ep = useEndpoint();
  const [status, setStatus] = useState("");
  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <details className="figure-stage mt-10 p-4">
      <summary className="font-semibold text-head">Connect your vLLM endpoint</summary>
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <label className="text-[13px]">Base URL<input className="field mt-1" value={ep.base} onChange={(e) => ep.setBase(e.target.value)} placeholder="https://your-host" autoComplete="off" /></label>
        <label className="text-[13px]">Model name<input className="field mt-1" value={ep.model} onChange={(e) => ep.setModel(e.target.value)} autoComplete="off" /></label>
        <label className="text-[13px]">API key (optional)<input className="field mt-1" type="password" value={ep.apiKey} onChange={(e) => ep.setApiKey(e.target.value)} autoComplete="off" /></label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn"
          disabled={!ep.base}
          onClick={async () => {
            setStatus("Testing…");
            try {
              const ids = await listModels(ep);
              ep.setConnected(true);
              setStatus(`Connected. Models: ${ids.join(", ") || "none listed"}`);
            } catch (e) {
              ep.setConnected(false);
              setStatus(`Error: ${errorText(e)}`);
            }
          }}
        >
          Test
        </button>
        <span className="text-[13px]" aria-live="polite">{status}</span>
      </div>
      <label className="mt-4 block text-[13px]">Prompt
        <textarea className="field mt-1 min-h-24 font-mono" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      </label>
      <button
        type="button"
        className="btn mt-2"
        disabled={!ep.base || !prompt || busy}
        onClick={async () => {
          setBusy(true);
          try { setReply(await chat(ep, [{ role: "user", content: prompt }])); } catch (e) { setReply(`Error: ${errorText(e)}`); }
          setBusy(false);
        }}
      >
        {busy ? "Sending…" : "Send"}
      </button>
      {reply !== null ? <div className="mt-3"><LiveReply text={reply} /></div> : null}
      <div className="mt-4">
        <p className="meta m-0 mb-1">Serve the submitted model</p>
        <div className="flex flex-wrap items-start gap-2">
          <code className="tc-code min-w-0 flex-1 break-all">{halo.serve_command ?? "\u2013"}</code>
          {halo.serve_command ? <CopyButton text={halo.serve_command} /> : null}
        </div>
      </div>
      <p className="meta mt-4 mb-0">
        <Gloss>The browser calls your endpoint directly, so the server must allow CORS and be served over https or from localhost. Your settings stay in this tab's memory and are sent only to the URL you typed.</Gloss>
      </p>
    </details>
  );
}
