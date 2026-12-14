# Crypto-Frontier Workbench

The companion app of the [Crypto-Frontier writeup](https://huggingface.co/spaces/zlaabsi/crypto-frontier): three tools to check its results item by item.

Live at **https://crypto-frontier-workbench.lovable.app**

Team lead: [@zlaabsi](https://github.com/zlaabsi)

<p align="center">
  <a href="https://crypto-frontier-workbench.lovable.app/#gh-light-mode-only"><img src="docs/lattice-light.svg" alt="Two nested hexagonal lattices: seven large cells, and nineteen small cells at the centre" width="360"></a><a href="https://crypto-frontier-workbench.lovable.app/#gh-dark-mode-only"><img src="docs/lattice-dark.svg" alt="Two nested hexagonal lattices: seven large cells, and nineteen small cells at the centre" width="360"></a>
</p>

<a href="https://crypto-frontier-workbench.lovable.app/#gh-light-mode-only"><img src="docs/figure-1.png" alt="Figure 1 of the home page: the score of Base and of the four checkpoints on the five suites" width="640"></a><a href="https://crypto-frontier-workbench.lovable.app/#gh-dark-mode-only"><img src="docs/figure-1-dark.png" alt="Figure 1 of the home page: the score of Base and of the four checkpoints on the five suites" width="640"></a>

Crypto-Frontier is a post-trained version of `google/gemma-4-26B-A4B-it` for defensive and post-quantum cryptography, made with [White Circle Halo](https://github.com/whitecircle/halo) 1.3.0 for the White Circle Halo competition (track `ft-gemma`). The model, its datasets and the writeup are released separately:

- Model: [zlaabsi/Gemma-4-26B-A4B-Crypto-Frontier](https://huggingface.co/zlaabsi/Gemma-4-26B-A4B-Crypto-Frontier)
- Dataset: [zlaabsi/Crypto-Frontier-Dataset](https://huggingface.co/datasets/zlaabsi/Crypto-Frontier-Dataset)
- Code and result files: [zlaabsi/halo](https://github.com/zlaabsi/halo), branch `competition`, folder `pqc/`

This app is the project's entry in the "Best use of Lovable" track. Nothing was trained or evaluated here: the app only displays results produced elsewhere.

## The three tools

| Page | What it shows |
|---|---|
| `/arena` Trace Arena | Base and the checkpoints side by side on the same test items: verdicts and explanations on CryptoBench, the end of each answer on the AICrypto multiple-choice questions, outcomes on the AICrypto CTF challenges, and every PQC-Frontier task across three seeds. An optional panel sends a prompt to a vLLM endpoint of your own. |
| `/dpo` DPO Explorer | 31 of the 611 preference pairs used for training: the conversation both answers start from, then the chosen answer beside the rejected one, with a line-by-line diff. |
| `/builder` Config Builder | The 28 evaluated checkpoints placed by how much of the expert update they carry, the two reward-hacking runs with and without White Circle, and the recorded Halo command of every training stage, with a slider for the mixing weight of the weight soups. |

The home page gives the context, three figures and the table of the five checkpoints.

### Trace Arena

Base, V3 and V4 on the same CryptoBench snippet, each with its verdict and its explanation. V1 and V2 kept a verdict only.

<a href="https://crypto-frontier-workbench.lovable.app/arena/#gh-light-mode-only"><img src="docs/arena.png" alt="Trace Arena, CryptoBench suite"></a><a href="https://crypto-frontier-workbench.lovable.app/arena/#gh-dark-mode-only"><img src="docs/arena-dark.png" alt="Trace Arena, CryptoBench suite"></a>

### DPO Explorer

One preference pair: the shared prefix, then the chosen answer beside the rejected one.

<a href="https://crypto-frontier-workbench.lovable.app/dpo/#gh-light-mode-only"><img src="docs/dpo.png" alt="DPO Explorer, one pair of the ML-KEM category"></a><a href="https://crypto-frontier-workbench.lovable.app/dpo/#gh-dark-mode-only"><img src="docs/dpo-dark.png" alt="DPO Explorer, one pair of the ML-KEM category"></a>

### Config Builder

The ablation explorer: each point is an evaluated checkpoint, the ringed ones are the checkpoints kept at the end of a generation, the dashed line is Base.

<a href="https://crypto-frontier-workbench.lovable.app/builder/#gh-light-mode-only"><img src="docs/builder.png" alt="Config Builder, ablation explorer"></a><a href="https://crypto-frontier-workbench.lovable.app/builder/#gh-dark-mode-only"><img src="docs/builder-dark.png" alt="Config Builder, ablation explorer"></a>

## Data

Every number on the site is read from five JSON files in `src/data/`; a sixth, `glossary.json`, holds the definitions shown when a dotted term is opened. No component holds a result.

| File | Content | Derived from |
|---|---|---|
| `benchmarks.json` | Scores of Base and V1 to V4 on five suites, the 28 ablation checkpoints, the 45-step curves of the two reward-hacking runs | `pqc/results/` and `pqc/writeup_space/data/` |
| `items.json` | Item-level outcomes: 54 CryptoBench snippets, 135 multiple-choice questions, 74 CTF challenges, 240 PQC-Frontier tasks | `pqc/results/` |
| `traces_arena.json` | Selected answers and outcomes shown in the Trace Arena | `pqc/results/` and the trajectories archive |
| `dpo_pairs_sample.json` | 31 preference pairs | `v4_dpo.jsonl` of the released dataset |
| `halo_recipes.json` | The seven training stages with their settings and recorded commands, the serving and evaluation commands, the nine White Circle policies | `competition/submission.yaml` and the training scripts |

Three things are deliberately absent. Question texts and snippet source code of the third-party benchmarks are not redistributed. The flags submitted on CTF challenges are masked to their first six characters. Scores of the ablation matrix are measured on the PQC validation split, while the table of the five checkpoints reports the frozen test split; both pages say so.

The endpoint panel calls the URL you type directly from your browser. The URL, the model name and the optional key stay in the page's memory and are sent nowhere else.

## Running it

The project is a TanStack Start app (React, TypeScript, Tailwind) with [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

```bash
bun run build
```

Charts are hand-built SVG with `d3-scale` and `d3-shape`. Formulas in model answers are rendered with KaTeX. The visual design follows the writeup: same colours, same typography, light and dark themes.

## How it was built

With Lovable's agent, driven from Claude Code through Lovable's MCP server, then synchronised to this repository. The five data files were uploaded as they are and checked by SHA-256 after each change.

## Third-party materials

- CryptoBench (Zenodo, DOI 10.5281/zenodo.23067051, CC BY 4.0): item identifiers, CWE labels and model verdicts only.
- AICrypto ([yuuwwang/aicrypto](https://huggingface.co/datasets/yuuwwang/aicrypto), MIT): challenge identifiers, categories and outcomes only.
- D3 (ISC), KaTeX (MIT), diff (BSD-3-Clause), TanStack Start and Router (MIT), Tailwind CSS (MIT), shadcn/ui components (MIT).

## Licence

Apache-2.0. See [LICENSE](LICENSE).
