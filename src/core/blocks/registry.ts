import type { AnyBlockDefinition } from "./types";

export type BlockRegistry = {
  readonly all: readonly AnyBlockDefinition[];
  get(variant: string): AnyBlockDefinition | undefined;
  variantsOf(type: string): readonly AnyBlockDefinition[];
  types(): readonly string[];
};

export function createRegistry(definitions: readonly AnyBlockDefinition[]): BlockRegistry {
  const byVariant = new Map<string, AnyBlockDefinition>();
  const byType = new Map<string, AnyBlockDefinition[]>();

  for (const def of definitions) {
    if (byVariant.has(def.variant)) {
      throw new Error(`Duplicate block variant "${def.variant}"`);
    }
    byVariant.set(def.variant, def);
    byType.set(def.type, [...(byType.get(def.type) ?? []), def]);
  }

  return {
    all: definitions,
    get: (variant) => byVariant.get(variant),
    variantsOf: (type) => byType.get(type) ?? [],
    types: () => [...byType.keys()],
  };
}
