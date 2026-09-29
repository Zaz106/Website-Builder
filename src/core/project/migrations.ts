import type { AnyBlockDefinition, BlockRegistry } from "../blocks";
import { pageRef } from "../blocks/links";
import { invertForMode, isHexColor } from "../theme/color";
import { findKit } from "../theme/kits";
import type { ColorMode, PaletteColors } from "../theme/types";
import { createId } from "./ids";

type Surfaces = { base: string; raised: string; muted: string };

/** Schema v2's neutral surfaces; frozen here so later theme changes can't alter old migrations. */
const V2_SURFACES: Record<ColorMode, Surfaces> = {
  light: { base: "#ffffff", raised: "#f7f7f7", muted: "#efefef" },
  dark: { base: "#0a0a0a", raised: "#151515", muted: "#1c1c1c" },
};

export type RawDocument = Record<string, unknown> & { schemaVersion: number };

type RawSection = Record<string, unknown> & {
  id: string;
  type: string;
  variant: string;
  version: number;
  props: Record<string, unknown>;
  overrides?: Record<string, unknown>;
  hidden?: boolean;
  name?: string;
};
type RawPage = Record<string, unknown> & { id: string; slug: string; sections: RawSection[] };

/** Palettes before schema v3 had no background colour. */
export type PaletteV1 = Omit<PaletteColors, "background">;

/** The v1 theme: one palette plus a preset name to guess the other mode from. */
export type ThemeV1 = {
  colors: PaletteV1;
  mode: ColorMode;
  borderRadius: "sharp" | "soft" | "rounded";
  buttonStyle: "filled" | "outlined";
  fonts: { heading: string; body: string };
  showBadge: boolean;
  presetName?: string;
};

const BUTTON_RADIUS = { sharp: 0, soft: 8, rounded: 40 } as const;
const CARD_RADIUS = { sharp: 0, soft: 8, rounded: 16 } as const;

function invertPalette(colors: PaletteV1): PaletteV1 {
  return {
    primary: invertForMode(colors.primary),
    secondary: invertForMode(colors.secondary),
    paragraph: invertForMode(colors.paragraph),
    accent: colors.accent,
  };
}

export function themeV1toV2(theme: ThemeV1) {
  const mode: ColorMode = theme.mode === "dark" ? "dark" : "light";
  const other: ColorMode = mode === "dark" ? "light" : "dark";
  const kit = findKit(theme.presetName);
  const radius = BUTTON_RADIUS[theme.borderRadius] ?? BUTTON_RADIUS.rounded;
  return {
    mode,
    palettes: {
      [mode]: theme.colors,
      [other]: kit ? { ...kit.palettes[other] } : invertPalette(theme.colors),
    } as Record<ColorMode, PaletteV1>,
    surfaces: structuredClone(V2_SURFACES),
    fonts: theme.fonts,
    showBadge: theme.showBadge,
    tokens: {
      buttonVariant: theme.buttonStyle === "filled" ? "filled" : "outlined",
      buttonRadius: radius,
      cardRadius: CARD_RADIUS[theme.borderRadius] ?? CARD_RADIUS.rounded,
      mediaRadius: CARD_RADIUS[theme.borderRadius] ?? CARD_RADIUS.rounded,
    },
  };
}

/** `/about`, `/about/`, `/` or `/about#x` as a page reference, if it names one of the pages. */
function pathToRef(href: string, pages: RawPage[]): string | undefined {
  const match = /^\/([a-z0-9-]*)\/?(?:#([A-Za-z0-9_-]{1,64}))?$/.exec(href);
  if (!match) return undefined;
  const page = pages.find((p) => p.slug === match[1]);
  if (!page) return undefined;
  const section = match[2] && page.sections.some((s) => s.id === match[2]) ? match[2] : undefined;
  return pageRef(page.id, section);
}

function relinkValue(value: unknown, pages: RawPage[]): unknown {
  if (Array.isArray(value)) return value.map((v) => relinkValue(v, pages));
  if (typeof value !== "object" || value === null) return value;
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) {
    out[key] =
      key === "href" && typeof v === "string" ? (pathToRef(v, pages) ?? v) : relinkValue(v, pages);
  }
  return out;
}

const signature = (s: RawSection) =>
  JSON.stringify([s.variant, s.version, s.props, s.overrides ?? null]);

/**
 * Pinned sections (navigation, footers) that were copied onto every page become one shared
 * component, so editing the header changes it everywhere. The most common version wins; pages
 * whose copy differs keep it as a detached section.
 */
function collapseShared(pages: RawPage[], registry: BlockRegistry) {
  const shared: Record<string, Record<string, unknown>> = {};
  const byType = new Map<string, RawSection[]>();
  for (const page of pages) {
    for (const section of page.sections) {
      if (!registry.get(section.variant)?.placement || section.hidden) continue;
      byType.set(section.type, [...(byType.get(section.type) ?? []), section]);
    }
  }
  for (const [, sections] of byType) {
    const groups = new Map<string, RawSection[]>();
    for (const s of sections) groups.set(signature(s), [...(groups.get(signature(s)) ?? []), s]);
    const [winner] = [...groups.values()].sort((a, b) => b.length - a.length);
    if (!winner) continue;
    const first = winner[0];
    const id = createId("shared");
    shared[id] = {
      id,
      name: first.name ?? registry.get(first.variant)?.label ?? first.type,
      type: first.type,
      variant: first.variant,
      version: first.version,
      props: first.props,
      ...(first.overrides ? { overrides: first.overrides } : {}),
    };
    for (const s of winner) {
      s.sharedId = id;
      s.props = {};
      delete s.overrides;
    }
  }
  return shared;
}

/** v1 → v2: palettes per mode, style tokens, page link references, shared headers and footers. */
export function migrateV1(doc: RawDocument, registry: BlockRegistry): RawDocument {
  const theme = doc.theme as ThemeV1;
  const colors = { ...theme.colors };
  for (const key of Object.keys(colors) as (keyof PaletteV1)[]) {
    if (!isHexColor(String(colors[key]))) colors[key] = "#777777";
  }
  const pages = structuredClone(doc.pages as RawPage[]);
  for (const page of pages) {
    for (const section of page.sections) section.props = relinkValue(section.props, pages) as Record<string, unknown>;
  }
  const shared = collapseShared(pages, registry);
  return {
    ...doc,
    schemaVersion: 2,
    theme: themeV1toV2({ ...theme, colors }),
    pages,
    shared,
    library: {},
  };
}

// v2 → v3

type ThemeV2 = {
  mode: ColorMode;
  palettes: Record<ColorMode, Record<string, string>>;
  surfaces?: Record<ColorMode, Surfaces>;
  fonts: { heading: string; body: string };
  showBadge: boolean;
  tokens?: Record<string, unknown>;
  kit?: string;
};

/** The original builder's purple, replaced by the blue the blocks were designed around. */
const LEGACY_PURPLE = "#6c5ce7";
const BLUE: Record<ColorMode, string> = { light: "#2563eb", dark: "#60a5fa" };
const SPACE_PX: Record<string, number> = { none: 0, compact: 80, default: 128, roomy: 160, spacious: 208 };
const WIDTH_TOKENS: Record<string, [string, number]> = {
  text: ["widthText", 720],
  narrow: ["widthNarrow", 960],
  standard: ["widthStandard", 1200],
  wide: ["widthWide", 1440],
};
const BLUR_PX: Record<string, number> = { soft: 8, strong: 24 };

const num = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : undefined;

function widthPx(value: unknown, tokens: Record<string, unknown>): number | undefined {
  if (value === "full") return 1920;
  const entry = typeof value === "string" ? WIDTH_TOKENS[value] : undefined;
  if (!entry) return undefined;
  return num(tokens[entry[0]] ?? entry[1], 560, 1920);
}

function prune<T extends Record<string, unknown>>(obj: T): T | undefined {
  for (const key of Object.keys(obj)) if (obj[key] === undefined) delete obj[key];
  return Object.keys(obj).length ? obj : undefined;
}

/**
 * Site tokens that blocks actually painted with become element styles; the rest were unused.
 * The button variant is dropped: it only styled primary buttons, and as a site style it would
 * restyle secondary buttons too.
 */
function tokensToStyles(tokens: Record<string, unknown>) {
  const styles = {
    button: prune({ radius: num(tokens.buttonRadius, 0, 40) }),
    card: prune({ radius: num(tokens.cardRadius, 0, 48) }),
    image: prune({ radius: num(tokens.mediaRadius, 0, 64) }),
  };
  const layout = {
    width: widthPx(tokens.contentWidth, tokens),
    spacing: typeof tokens.density === "string" ? SPACE_PX[tokens.density] : undefined,
  };
  return { styles: prune(styles) ?? {}, layout: prune(layout) ?? {} };
}

const TEXT_ROLES: Record<string, string> = { primary: "heading", secondary: "subheading", paragraph: "body" };

/**
 * Section mode, surfaces and texture are gone: whatever background they produced becomes a plain
 * colour (text follows it automatically), blur becomes px and palette overrides move onto the
 * block's text elements where it declares them.
 */
function overridesV2toV3(
  raw: Record<string, unknown> | undefined,
  theme: ThemeV2,
  surfaces: Record<ColorMode, Surfaces>,
  def: AnyBlockDefinition | undefined,
) {
  if (!raw) return undefined;
  const mode: ColorMode = raw.mode === "dark" || raw.mode === "light" ? raw.mode : theme.mode;
  const other: ColorMode = mode === "dark" ? "light" : "dark";
  const bg = { ...((raw.background as Record<string, unknown>) ?? {}) };
  let color: unknown;
  switch (bg.surface) {
    case "raised":
    case "muted":
      color = surfaces[mode][bg.surface];
      break;
    case "inverse":
      color = surfaces[other].base;
      break;
    case "accent":
      color = theme.palettes[mode].accent;
      break;
    case "custom":
      color = bg.color;
      break;
    default:
      if (mode !== theme.mode) color = surfaces[mode].base;
  }
  delete bg.surface;
  delete bg.texture;
  bg.color = typeof color === "string" && isHexColor(color) ? color : undefined;
  bg.blur = typeof bg.blur === "string" ? BLUR_PX[bg.blur] : undefined;
  if (typeof bg.overlay === "number" && bg.overlay > 0 && bg.overlayColor === undefined)
    bg.overlayColor = mode === "dark" ? "#000000" : "#ffffff";

  const style = (raw.style as Record<string, unknown>) ?? {};
  const layout = {
    width: widthPx(style.contentWidth, theme.tokens ?? {}),
    spaceTop: typeof style.spaceTop === "string" ? SPACE_PX[style.spaceTop] : undefined,
    spaceBottom: typeof style.spaceBottom === "string" ? SPACE_PX[style.spaceBottom] : undefined,
  };

  const slots = structuredClone((raw.slots as Record<string, Record<string, unknown>>) ?? {});
  const colors = (raw.colors as Record<string, unknown>) ?? {};
  for (const [name, slot] of Object.entries(def?.design?.slots ?? {})) {
    const key = Object.keys(TEXT_ROLES).find((k) => TEXT_ROLES[k] === slot.role);
    const value = key ? colors[key] : undefined;
    if (typeof value === "string" && isHexColor(value) && slots[name]?.color === undefined)
      slots[name] = { ...slots[name], color: value };
  }

  return prune({ background: prune(bg), layout: prune(layout), slots: prune(slots) });
}

/** v2 → v3: element styles replace tokens, palettes gain the background, no surfaces or library. */
export function migrateV2(doc: RawDocument, registry: BlockRegistry): RawDocument {
  const theme = doc.theme as ThemeV2;
  const surfaces = theme.surfaces ?? V2_SURFACES;
  const palettes = {} as Record<ColorMode, Record<string, string>>;
  for (const mode of ["light", "dark"] as const) {
    const palette = { ...theme.palettes[mode] };
    if (String(palette.accent).toLowerCase() === LEGACY_PURPLE) palette.accent = BLUE[mode];
    palette.background = surfaces[mode]?.base ?? V2_SURFACES[mode].base;
    palettes[mode] = palette;
  }
  const fixed: ThemeV2 = { ...theme, palettes };
  const { styles, layout } = tokensToStyles(theme.tokens ?? {});

  const upgrade = <T extends Record<string, unknown>>(section: T): T => {
    const overrides = overridesV2toV3(
      section.overrides as Record<string, unknown> | undefined,
      fixed,
      surfaces,
      registry.get(String(section.variant)),
    );
    const next: Record<string, unknown> = { ...section };
    if (overrides) next.overrides = overrides;
    else delete next.overrides;
    return next as T;
  };

  const pages = (doc.pages as RawPage[]).map((page) => ({
    ...page,
    sections: page.sections.map(upgrade),
  }));
  const shared = Object.fromEntries(
    Object.entries((doc.shared as Record<string, Record<string, unknown>>) ?? {}).map(([id, s]) => [id, upgrade(s)]),
  );

  const next: RawDocument = {
    ...doc,
    schemaVersion: 3,
    theme: {
      mode: theme.mode,
      palettes,
      fonts: theme.fonts,
      showBadge: theme.showBadge,
      styles,
      layout,
      ...(theme.kit && theme.kit !== "Bold" ? { kit: theme.kit } : {}),
    },
    pages,
    shared,
  };
  delete next.library;
  return next;
}
