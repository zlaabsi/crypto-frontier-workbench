import benchmarksJson from "./benchmarks.json";
import itemsJson from "./items.json";
import tracesJson from "./traces_arena.json";
import dpoJson from "./dpo_pairs_sample.json";
import haloJson from "./halo_recipes.json";
import { MODEL_ORDER, type Benchmarks, type DpoSample, type Generation, type HaloRecipes, type Items, type ModelId, type TracesArena } from "./types";

export * from "./types";

export const benchmarks = benchmarksJson as unknown as Benchmarks;
export const items = itemsJson as unknown as Items;
export const traces = tracesJson as unknown as TracesArena;
export const dpo = dpoJson as unknown as DpoSample;
export const halo = haloJson as unknown as HaloRecipes;

/** Generations present in the data, in canonical model order. */
export function orderedGenerations(): Generation[] {
  const gens = benchmarks.generations ?? [];
  return MODEL_ORDER.flatMap((id: ModelId) => gens.filter((g) => g.id === id));
}

export const DASH = "\u2013";
/** Formats a value read from data; anything missing becomes an en dash. */
export function fmt(v: unknown, digits?: number): string {
  if (typeof v === "number" && Number.isFinite(v)) return digits === undefined ? String(v) : v.toFixed(digits);
  if (typeof v === "string" && v.length > 0) return v;
  return DASH;
}
