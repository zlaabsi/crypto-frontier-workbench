import benchmarksJson from "./benchmarks.json";
import itemsJson from "./items.json";
import tracesJson from "./traces_arena.json";
import dpoJson from "./dpo_pairs_sample.json";
import haloJson from "./halo_recipes.json";
import glossaryJson from "./glossary.json";
import { MODEL_ORDER, type Benchmarks, type DpoSample, type Generation, type GlossaryEntry, type HaloRecipes, type Items, type ModelId, type TracesArena } from "./types";

export * from "./types";

export const benchmarks = benchmarksJson as unknown as Benchmarks;
export const items = itemsJson as unknown as Items;
export const traces = tracesJson as unknown as TracesArena;
export const dpo = dpoJson as unknown as DpoSample;
export const halo = haloJson as unknown as HaloRecipes;
export const glossary = glossaryJson as GlossaryEntry[];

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

/** Display name of a model, from benchmarks.generations; falls back to the raw key. */
export function nameOf(id: string): string {
  return (benchmarks.generations ?? []).find((g) => g.id === id)?.name ?? id;
}
/** CSS colour of a model series. Unknown keys use the Base colour. */
export function seriesColor(id: string): string {
  return (MODEL_ORDER as readonly string[]).includes(id) ? `var(--c-${id})` : "var(--c-base)";
}
/** Keys of a record, canonical models first (Base, V1..V4), then any others. */
export function orderedKeys(obj: object | undefined | null): string[] {
  if (!obj) return [];
  const keys = Object.keys(obj);
  const known = MODEL_ORDER.filter((m) => keys.includes(m));
  return [...known, ...keys.filter((k) => !(MODEL_ORDER as readonly string[]).includes(k))];
}
