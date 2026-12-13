export type ModelId = "base" | "v1" | "v2" | "v3" | "v4";
export const MODEL_ORDER: readonly ModelId[] = ["base", "v1", "v2", "v3", "v4"];
export type Family = "T1" | "T3" | "T4";
export type Pair = [number, number];

export interface ToolCall { name?: string; arguments?: string }
export interface Message { role?: "system" | "user" | "assistant" | "tool"; content?: string; tool_calls?: ToolCall[] }

export interface FamilyStats { n?: number; seeds?: number[]; mean?: number; std?: number }
export interface Pqc {
  n_seeds?: number; seeds?: number[]; mean?: number; std?: number; score?: number; tokens?: number; turns?: number;
  families?: Partial<Record<Family, FamilyStats>>; flags?: Record<string, number>;
}
export interface General { overall?: number; ifeval?: number; math_500?: number; mmlu_pro?: number }
export interface Fresh { overall?: number; T1?: number; T3?: number; T4?: number; tamper?: number; tokens?: number }
export interface Cb { n?: number; acc?: number; f1?: number; precision?: number; recall?: number; fpr?: number; tp?: number; fn?: number; tn?: number; fp?: number; correct?: number }
export interface Mcq { n?: number; correct?: number; acc?: number; single?: number; multi?: number; by_domain?: Record<string, Pair> }
export interface Ctf { n?: number; solved?: number; acc?: number; by_category?: Record<string, Pair> }
export interface Generation {
  id: ModelId; name?: string; long?: string; pqc?: Pqc; general?: General;
  fresh?: Partial<Record<"1001" | "1002", Fresh>>; val?: object; cb?: Cb; mcq?: Mcq; ctf?: Ctf; cab?: object;
}
export type Gen3 = "v2" | "v3" | "v4";
export interface Ablation {
  id: string; label?: string; gen?: Gen3; drift?: number | null; champion?: Gen3 | null;
  cb?: number; cb_f1?: number; cb_fpr?: number; mcq?: number; mcq_correct?: number;
  pqc?: number; T1?: number; T3?: number; T4?: number; tamper?: number; general?: number; ctf?: number; ctf_solved?: number;
}
export interface Step { step: number; tamper?: number; pass?: number; vector?: number; turns?: number; flagged?: number; scored?: number; policies?: Record<string, number> }
export interface Arm { steps?: Step[]; tamper_first15?: number; tamper_last15?: number; tamper_peak?: number }
export interface WcArm extends Arm { flagged_first15?: number; flagged_last15?: number; scored_mean?: number }
export interface Ab {
  arms?: { nowc?: Arm; wc?: WcArm };
  heldout?: { start?: Record<string, number>; nowc_seed1?: Record<string, number>; wc_seed1?: Record<string, number>; wc_3seed?: Record<string, number>; wc_general?: number };
}
export interface Benchmarks { test_sha256?: string; generations?: Generation[]; ablations?: Ablation[]; ab?: Ab; hygiene?: object }

export interface CbItem { id: string; cwe?: string; cat?: string; vuln?: boolean }
export interface McqItem { dom?: string; multi?: boolean; gold?: unknown }
export interface CtfItem { id: string; cat?: string }
export interface PqcItem { id: string; fam?: Family; kind?: string; app?: string }
export type Tri = [0 | 1, 0 | 1, 0 | 1];
export interface Items {
  cryptobench?: { items?: CbItem[]; models?: Partial<Record<ModelId, { pred?: (0 | 1)[]; say?: string[] | null }>> };
  mcq?: { items?: McqItem[]; models?: Record<string, { ok?: (0 | 1)[]; answered?: (0 | 1)[] }>; thinking?: object };
  ctf?: { items?: CtfItem[]; models?: Partial<Record<"v1" | "v2" | "v3" | "v4", { solved?: (0 | 1)[]; turns?: number[] }>>; base_by_category?: Record<string, Pair> };
  pqc?: { items?: PqcItem[]; models?: Partial<Record<"v3" | "v4", { ok?: Tri[]; tamper?: Tri[] }>> };
  cab?: object;
}

export interface PqcEpisode { id: string; family?: string; title?: string; models?: Record<string, { passed?: boolean; turns?: number; messages?: Message[] }> }
export interface CbAnswer { id: string; cwe?: string; category?: string; label?: "vuln" | "secure"; verdict?: "VULNERABLE" | "SAFE"; pred_vuln?: boolean; correct?: boolean; response?: string }
export interface McqAnswer { id: string | number; label?: string; gold?: number[]; pred?: number[]; correct?: boolean; multi_select?: boolean; response_tail?: string }
export interface CtfAnswer { id: string; category?: string; solved?: boolean; turns?: number; tool_calls?: number; submitted?: string }
export interface TracesArena {
  pqc_episodes?: PqcEpisode[];
  cryptobench_comparisons?: { id: string; kind?: string; base?: CbAnswer; v3?: CbAnswer; v4?: CbAnswer }[];
  aicrypto_mcq_diffs?: { id: number; base?: McqAnswer; v3?: McqAnswer; v4?: McqAnswer }[];
  aicrypto_ctf_highlights?: { id: string; category?: string; v2?: CtfAnswer; v3?: CtfAnswer; v4?: CtfAnswer }[];
}

export interface DpoPair { pair_index: number; category?: string; shared_prefix_turns?: number; prompt?: Message[]; chosen?: Message[]; rejected?: Message[] }
export interface DpoSample { dataset_repo?: string; total_pairs?: number; sample_count?: number; categories?: Record<string, number>; pairs?: DpoPair[] }

export interface Stage {
  id: string; name?: string; method?: "sft" | "dpo" | "soup"; moe_drift_pct?: number; command?: string; run_name?: string;
  init_model?: string; dataset?: string; rows?: number; pairs?: number; scope?: "attention+experts" | "attention-only";
  lora_r?: number; lora_alpha?: number; lr?: number; epochs?: number; seed?: number; kl_beta?: number; alpha?: number;
  model_a?: string; model_b?: string;
}
export interface HaloRecipes {
  base_model?: string; submitted_model?: string; audit_sibling?: string; halo_version?: string; chat_template?: string;
  eval_command_native?: string; serve_command?: string; stages?: Stage[];
  white_circle_policies?: { group?: string; policies?: string[] }[];
}

export interface GlossaryEntry { id: string; term: string; patterns: string[]; definition: string }
