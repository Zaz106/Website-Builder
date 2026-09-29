import { getDefaultContent, sanitizeProps, type BlockRegistry } from "../blocks";
import { isHexColor } from "../theme/color";

import { createPage } from "./factory";
import { createId } from "./ids";
import type { PaletteV1, RawDocument, ThemeV1 } from "./migrations";
import type { PageDocument, SectionInstance } from "./types";

/** Shape saved to localStorage["luxe-builder-state"] by the original builder. */
export type LegacyState = {
  globalStyles: {
    colors: PaletteV1;
    borderRadius: ThemeV1["borderRadius"];
    buttonStyle: ThemeV1["buttonStyle"];
    theme: "light" | "dark";
    fonts: { heading: string; body: string };
    showBadge: boolean;
    activePresetName?: string;
  };
  pageSections: Record<
    string,
    { id: string; title: string; isVisible: boolean; designVariant?: string }[]
  >;
  sectionContent: Record<string, Record<string, unknown>>;
};

export function isLegacyState(raw: unknown): raw is LegacyState {
  return (
    typeof raw === "object" &&
    raw !== null &&
    "globalStyles" in raw &&
    "pageSections" in raw &&
    !("schemaVersion" in raw)
  );
}

const LEGACY_DEFAULTS: ThemeV1 = {
  colors: { primary: "#111111", secondary: "#555555", paragraph: "#666666", accent: "#2563eb" },
  mode: "light",
  borderRadius: "rounded",
  buttonStyle: "outlined",
  fonts: { heading: "Satoshi", body: "Satoshi" },
  showBadge: true,
};

function legacyTheme(gs: LegacyState["globalStyles"]): ThemeV1 {
  const colors = { ...LEGACY_DEFAULTS.colors };
  for (const key of Object.keys(colors) as (keyof PaletteV1)[]) {
    const value = gs.colors?.[key];
    if (typeof value === "string" && isHexColor(value.slice(0, 7))) colors[key] = value.slice(0, 7);
  }
  return {
    colors,
    mode: gs.theme === "dark" ? "dark" : "light",
    borderRadius: gs.borderRadius ?? LEGACY_DEFAULTS.borderRadius,
    buttonStyle: gs.buttonStyle ?? LEGACY_DEFAULTS.buttonStyle,
    fonts: gs.fonts ?? LEGACY_DEFAULTS.fonts,
    showBadge: gs.showBadge ?? true,
    ...(gs.activePresetName ? { presetName: gs.activePresetName } : {}),
  };
}

/**
 * Converts the original builder's state into a schema v1 document; `migrateProject` upgrades it.
 * Content used to be keyed by section id across all pages, so each page now gets its own copy.
 * Hidden sections were used as an "add section" palette; they're dropped unless they had content.
 */
export function convertLegacyState(legacy: LegacyState, registry: BlockRegistry): RawDocument {
  const types = [...registry.types()].sort((a, b) => b.length - a.length);
  const typeOf = (id: string) => types.find((t) => id === t || id.startsWith(`${t}-`));

  const pageNumbers = Object.keys(legacy.pageSections ?? {})
    .map(Number)
    .sort((a, b) => a - b);

  const pages: PageDocument[] = pageNumbers.map((num, index) => {
    const sections: SectionInstance[] = [];
    for (const item of legacy.pageSections[String(num)] ?? []) {
      const type = typeOf(item.id);
      if (!type) continue;
      const candidates = registry.variantsOf(type);
      // Without an explicit variant the original builder showed its first design of the type.
      const def =
        (item.designVariant && registry.get(item.designVariant)) ||
        candidates.find((d) => d.status === "legacy") ||
        candidates[0];
      if (!def) continue;
      const raw = legacy.sectionContent?.[item.id] ?? {};
      const hasContent = Object.keys(raw).length > 0;
      // The original builder's content matches version 1 of each block.
      const stored = def.migrate && def.version > 1 ? def.migrate(raw, 1) : raw;
      if (!item.isVisible && !hasContent) continue;
      sections.push({
        id: createId("sec"),
        type: def.type,
        variant: def.variant,
        version: def.version,
        props: { ...getDefaultContent(def), ...sanitizeProps(def, stored) },
        ...(item.isVisible ? {} : { hidden: true }),
        ...(/^Feature Section \d+$/.test(item.title) || item.title === def.label
          ? {}
          : { name: item.title }),
      });
    }
    const name = index === 0 ? "Home" : `Page ${num}`;
    return {
      id: createId("page"),
      name,
      slug: index === 0 ? "" : `page-${num}`,
      seo: { title: name, description: "" },
      sections,
    };
  });

  const now = new Date().toISOString();
  const fallback = createPage(registry, { name: "Home", slug: "" });
  return {
    schemaVersion: 1,
    id: createId("proj"),
    name: "My site",
    createdAt: now,
    updatedAt: now,
    theme: legacyTheme(legacy.globalStyles),
    pages: pages.length ? pages : [fallback],
    assets: {},
  };
}
