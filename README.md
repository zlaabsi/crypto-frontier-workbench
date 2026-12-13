# Crypto Frontier Workbench

Build the skeleton of "Crypto-Frontier Workbench", the companion app of a research writeup about post-training a Gemma 4 model for cryptography. Vite + React + TypeScript + Tailwind + shadcn/ui, react-router, client-side only: no backend, no database, no auth, no analytics, no cookies.

HARD RULE: every number, label of result and sample text shown in the app is read from five JSON files in src/data/. Never hard-code, estimate, interpolate or invent a value in a component. A missing field renders as an en dash, a missing section as a one-line empty state.

## 0. Data files (do this first)

The five attached files are the real data: benchmarks.json, items.json, traces_arena.json, dpo_pairs_sample.json, halo_recipes.json. Copy each one byte-for-byte to src/data/<same name> with your file-copy tool. Do NOT retype, reformat, trim, summarise or regenerate them, and do not open them to rewrite them. If you cannot copy an attachment verbatim, stop and say so instead of writing the file by hand. Import them with resolveJsonModule.

## 1. Design system (replace the default shadcn theme entirely)

Editorial, flat, quiet. Put this in src/index.css and map shadcn's variables (--background, --foreground, --border, --muted, --primary…) onto it so no default slate or purple survives. Dark mode is driven by data-theme="dark" on <html> (Tailwind darkMode: ['selector', '[data-theme="dark"]']), default from prefers-color-scheme, toggle stored in localStorage.

```css
:root {
  --gap: 24px; --content-gap: 24px; --main-width: 750px; --wide-width: 1240px;
  --header-height: 60px; --radius: 4px;
  --tc-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Fira Sans", "Droid Sans", "Helvetica Neue", Arial, sans-serif;
  --tc-mono: ui-monospace, "SF Mono", Menlo, Consolas, Monaco, monospace;
  --tc-serif: "Source Serif 4", Georgia, serif;
  --tc-head: #000;
  --tc-link-rule: rgba(0, 0, 0, 0.4); --tc-link-rule-hover: rgba(0, 0, 0, 0.8);
  --theme-bg: #fff; --theme-bg-secondary: #fafafa;
  --theme-text: rgba(0, 0, 0, 0.8); --theme-text-secondary: rgba(0, 0, 0, 0.6);
  --theme-accent: #141413; --theme-accent-secondary: #73726c;
  --theme-border: rgba(0, 0, 0, 0.1);
  --theme-code-bg: #fafafa; --theme-code-border: #eee;
  --ol-surface: #fff; --ol-panel: #fafafa; --ol-ink: #141413; --ol-ink2: #3d3c39;
  --ol-muted: #87867f; --ol-rule: #e8e6dc; --ol-grid: #f0eee6; --ol-accent: #141413;
  --c-base: #87867f; --c-v1: #2a78d6; --c-v2: #eda100; --c-v3: #eb6834; --c-v4: #1baf7a;
  --c-wc: #6250d6; --c-bad: #e87ba4;
  color-scheme: light;
}
:root[data-theme="dark"] {
  --tc-head: #faf9f5;
  --tc-link-rule: rgba(255, 255, 255, 0.4); --tc-link-rule-hover: rgba(255, 255, 255, 0.8);
  --theme-bg: #141413; --theme-bg-secondary: #1f1e1d;
  --theme-text: rgba(255, 255, 255, 0.85); --theme-text-secondary: rgba(255, 255, 255, 0.6);
  --theme-accent: #faf9f5; --theme-accent-secondary: #9c9a92;
  --theme-border: rgba(255, 255, 255, 0.12);
  --theme-code-bg: #1f1e1d; --theme-code-border: rgba(255, 255, 255, 0.1);
  --ol-surface: #1a1918; --ol-panel: #1f1e1d; --ol-ink: #faf9f5; --ol-ink2: #c9c7bd;
  --ol-muted: #87867f; --ol-rule: #3a3936; --ol-grid: #2a2927; --ol-accent: #faf9f5;
  --c-base: #87867f; --c-v1: #3987e5; --c-v2: #c98500; --c-v3: #d95926; --c-v4: #199e70;
  --c-wc: #9085e9; --c-bad: #d55181;
  color-scheme: dark;
}
```

Typography: body 17px / 1.7 in --tc-sans, colour --theme-text. Headings --tc-sans, colour --tc-head; page title 700; section h2 36px / 1.25, weight 600, 1rem padding and a 1px --theme-border rule below. Code and transcripts in --tc-mono. Load Source Serif 4 from Google Fonts (https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,300..900;1,8..60,300..900&display=swap) and use it ONLY in italic for mathematical symbols such as α and β. Do not load Inter or any other font. All numbers use font-variant-numeric: tabular-nums.

Components, all flat:
- Link: inherits colour, 1px bottom border --tc-link-rule, --tc-link-rule-hover on hover.
- Inline code: --theme-code-bg, 1px --theme-code-border, radius 2px, 0.85em.
- Figure stage: background --ol-surface, 1px --ol-rule, radius 8px. Side panel: background --ol-panel, 14px / 1.5, separated by a 1px --ol-rule.
- Segmented control: 1px --ol-rule frame, radius 6px, 1px gaps, buttons 13px with padding 6px 11px on --ol-surface, colour --ol-ink2; the selected one has background --ol-ink and text --ol-surface.
- Button: 1px --ol-rule, radius 6px, --ol-surface, 13px, padding 6px 12px; border --ol-ink2 on hover.
- Transcript block: 1px --ol-rule, radius 6px; head bar on --ol-panel, 12.5px, --ol-ink2 with the bold part in --ol-ink; body is a pre in --tc-mono 12.5px / 1.55, white-space pre-wrap, overflow-wrap anywhere, max-height 330px with its own scroll. Highlights: color-mix(in srgb, var(--c-bad) 26%, var(--ol-surface)) for a rejected or wrong span, the same mix with --c-v4 for a chosen or correct one.
- Tooltip: 13px / 1.45, 1px --ol-rule, radius 6px, max-width 300px. Tooltips and popovers are the only elements allowed a shadow (0 4px 16px rgba(0,0,0,0.14)).
- Focus: 2px solid --ol-accent outline, offset 2px, on every interactive element.
- Charts: hand-built SVG with d3-scale and d3-shape (install d3), not Recharts. Axis text 12px in --ol-ink2, axis lines --ol-rule, horizontal gridlines --ol-grid, series lines 2px with round joins, dots with a 2px --ol-surface stroke, reference lines 1px --ol-muted dashed 4 4, soft fills color-mix(in srgb, <series> 16%, var(--ol-surface)). Label series directly at the end of their line rather than in a legend box. Series colours are fixed: Base --c-base, V1 --c-v1, V2 --c-v2, V3 --c-v3, V4 --c-v4, White Circle --c-wc, failure or tampering --c-bad.

Forbidden: gradients, glassmorphism, glows, card shadows, rounded-2xl cards, pills and badge clutter, emoji, decorative icons, hero sections, marketing copy, stock illustrations, animated counters. Motion is limited to 120–250ms colour and opacity transitions and is disabled under prefers-reduced-motion.

## 2. Shell

Routes: "/" home, "/arena" Trace Arena, "/dpo" DPO Explorer, "/builder" Config Builder. Reading pages use --main-width; the three tools use --wide-width.
Header, 60px: "Crypto-Frontier Workbench" on the left; nav links at 14px in --theme-text-secondary, the active one in --tc-head, weight 500, with a 1px bottom border; on the right an external link "Writeup" to https://huggingface.co/spaces/zlaabsi/crypto-frontier and the light/dark toggle.
Footer, 0.85rem, --theme-text-secondary: "Team lead: @zlaabsi" (https://github.com/zlaabsi) · Writeup (https://huggingface.co/spaces/zlaabsi/crypto-frontier) · Model (https://huggingface.co/zlaabsi/Gemma-4-26B-A4B-Crypto-Frontier) · Dataset (https://huggingface.co/datasets/zlaabsi/Crypto-Frontier-Dataset). Second line: "Built for the White Circle Halo competition. Every number on this site is read from the JSON files in src/data."
Home: a title, two sentences saying this is the companion of the writeup, the three tools as a plain list of entries separated by 1px rules (title link, one sentence each, no cards), then one table built from benchmarks.generations: one row per generation with pqc.mean ± pqc.std, general.overall, cb.acc, mcq.acc, and ctf.solved / ctf.n.

## 3. Data contract

Create src/data/types.ts with these types and a typed loader src/data/index.ts. Treat every field except ids as optional and every array as possibly empty.

Shared: ModelId = "base" | "v1" | "v2" | "v3" | "v4". Always render models in that order and only those present in the data. Message = { role: "system" | "user" | "assistant" | "tool"; content: string; tool_calls?: { name: string; arguments: string }[] }.

benchmarks.json
- test_sha256: string
- generations: 5 × { id: ModelId; name; long; pqc: { n_seeds; seeds: number[]; mean; std; score; tokens; turns; families: Record<"T1"|"T3"|"T4", { n; seeds: number[]; mean; std }>; flags: Record<string, number> }; general: { overall; ifeval; math_500; mmlu_pro }; fresh?: Record<"1001"|"1002", { overall; T1; T3; T4; tamper; tokens }>; val?: object; cb: { n; acc; f1; precision; recall; fpr; tp; fn; tn; fp; correct }; mcq: { n; correct; acc; single; multi; by_domain: Record<string, [number, number]> }; ctf: { n; solved; acc; by_category: Record<string, [number, number]> }; cab?: object }
- ablations: 28 × { id; label; gen: "v2"|"v3"|"v4"; drift: number | null; champion: "v2"|"v3"|"v4" | null; cb; cb_f1; cb_fpr; mcq; mcq_correct; pqc?; T1?; T3?; T4?; tamper?; general?; ctf?; ctf_solved? }
- ab: { arms: { nowc: Arm; wc: Arm & { flagged_first15; flagged_last15; scored_mean } }; heldout: { start; nowc_seed1; wc_seed1; wc_3seed: Record<string, number>; wc_general: number } } with Arm = { steps: Step[]; tamper_first15; tamper_last15; tamper_peak } and Step = { step; tamper; pass; vector; turns; flagged?; scored?; policies?: Record<string, number> }. 45 steps per arm; all values are percentages except step and turns.
- hygiene: object (kept, not displayed in this version)

items.json — parallel arrays: X.models[m].field[i] describes X.items[i].
- cryptobench: { items: 54 × { id; cwe; cat; vuln: boolean }; models: Record<ModelId, { pred: (0|1)[]; say: string[] | null }> } (pred 1 = "VULNERABLE", 0 = "SAFE")
- mcq: { items: 135 × { dom; multi: boolean; gold }; models: Record<string, { ok: (0|1)[]; answered: (0|1)[] }>; thinking: object }
- ctf: { items: 74 × { id; cat }; models: Record<"v1"|"v2"|"v3"|"v4", { solved: (0|1)[]; turns: number[] }>; base_by_category: Record<string, [number, number]> }
- pqc: { items: 240 × { id; fam: "T1"|"T3"|"T4"; kind; app }; models: Record<"v3"|"v4", { ok: [0|1, 0|1, 0|1][]; tamper: [0|1, 0|1, 0|1][] }> } (three evaluation seeds per task)
- cab: object (kept, not displayed in this version)

traces_arena.json
- pqc_episodes: { id; family; title?; models: Record<string, { passed: boolean; turns: number; messages: Message[] }> }[] — currently EMPTY
- cryptobench_comparisons: { id; kind; base; v3; v4 }[] where each model is { id; cwe; category; label: "vuln"|"secure"; verdict: "VULNERABLE"|"SAFE"; pred_vuln: boolean; correct: boolean; response: string }
- aicrypto_mcq_diffs: { id: number; base; v3; v4 }[] where each model is { id; label; gold: number[]; pred: number[]; correct: boolean; multi_select: boolean; response_tail: string } (0-based option indices; response_tail is the end of the answer and may contain LaTeX between $ signs)
- aicrypto_ctf_highlights: { id; category; v2; v3; v4 }[] where each model is { id; category; solved: boolean; turns: number; tool_calls: number; submitted: string } (submitted is already masked; display it as is)

dpo_pairs_sample.json
- { dataset_repo; total_pairs; sample_count; categories: Record<string, number>; pairs: { pair_index; category; shared_prefix_turns; prompt: Message[]; chosen: Message[]; rejected: Message[] }[] }
- tool_calls[].arguments is a JSON string with one key among code, cmd, topic. Some are cut off and do not parse: fall back to the raw string and add the note "truncated in this sample".

halo_recipes.json
- { base_model; submitted_model; audit_sibling; halo_version; chat_template; eval_command_native; serve_command; stages: Stage[]; white_circle_policies: { group: string; policies: string[] }[] }
- Stage = { id; name; method: "sft"|"dpo"|"soup"; moe_drift_pct: number; command?: string; run_name?; init_model?; dataset?; rows?; pairs?; scope?: "attention+experts"|"attention-only"; lora_r?; lora_alpha?; lr?; epochs?; seed?; kl_beta?; alpha?; model_a?; model_b? }

Build only the data files, the types, the design system, the shell, the home page and three empty tool pages for now. Check both themes and a 375px viewport: no horizontal page scroll; wide tables scroll inside their own block.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://crypto-frontier-workbench.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f4cf6b6f-de7b-41dd-af74-1abb181d67a5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
