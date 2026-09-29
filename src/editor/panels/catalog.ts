import { registry } from "@/blocks/registry";
import type { AnyBlockDefinition } from "@/core/blocks";

export type BlockCategory = { category: string; blocks: AnyBlockDefinition[] };

const byQuality = (a: AnyBlockDefinition, b: AnyBlockDefinition) =>
  Number(a.status === "legacy") - Number(b.status === "legacy");

/** Library categories in registry order; within each, stable blocks before legacy ones. */
export const CATEGORIES: BlockCategory[] = (() => {
  const map = new Map<string, AnyBlockDefinition[]>();
  for (const def of registry.all.filter(def => def.status !== "legacy")) map.set(def.category, [...(map.get(def.category) ?? []), def]);
  return [...map.entries()].map(([category, blocks]) => ({
    category,
    blocks: [...blocks].sort(byQuality),
  }));
})();

export function searchBlocks(query: string): AnyBlockDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return CATEGORIES.flatMap((c) => c.blocks).filter((def) =>
    `${def.label} ${def.category} ${def.type} ${def.description ?? ""}`.toLowerCase().includes(q),
  );
}

/** Other layouts for a section type, stable first. */
export const variantsOf = (type: string) => [...registry.variantsOf(type)].filter(def => def.status !== "legacy").sort(byQuality);
