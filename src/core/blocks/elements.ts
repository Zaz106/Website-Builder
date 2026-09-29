import type { AnyBlockDefinition } from "./types";
import type { FieldDef } from "./fields";

/** Stable identity belongs to content, never a persisted array-index override. */
export function keyedItems(items: Record<string, unknown>[]): Record<string, unknown>[] {
  const used = new Set<string>();
  return items.map((item, index) => {
    let key = typeof item._key === "string" && /^[\w-]{1,80}$/.test(item._key) ? item._key : `item-${index + 1}`;
    while (used.has(key)) key += "-copy";
    used.add(key);
    return { ...item, _key: key };
  });
}

export function elementField(def: AnyBlockDefinition, path: string): FieldDef | undefined {
  const [key, child, extra] = path.split(".");
  const field = def.fields[key] as FieldDef | undefined;
  if (extra) return undefined;
  return child ? (field?.kind === "repeater" ? field.fields[child] : undefined) : field;
}

export function validateElements(def: AnyBlockDefinition) {
  for (const [name, slot] of Object.entries(def.design?.slots ?? {})) {
    for (const path of slot.fields ?? []) {
      if (!elementField(def, path)) throw new Error(`${def.variant}.${name}: unknown content field ${path}`);
      if (path.includes(".") && !slot.repeats) throw new Error(`${def.variant}.${name}: repeated content requires repeats`);
    }
    if (slot.visibility && (def.fields[slot.visibility] as FieldDef | undefined)?.kind !== "boolean") {
      throw new Error(`${def.variant}.${name}: visibility must reference a boolean field`);
    }
  }
}
