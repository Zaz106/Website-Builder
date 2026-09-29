import { cssRule, isScopeId, type NumberControl } from "./slots";
import type { SectionLayout, SiteLayout } from "./types";

/**
 * Content width and section spacing. Values are px at desktop width; spacing scales down with the
 * page. The section background always spans the page; width caps the content inside it.
 * Copied verbatim into exports; keep it dependency-free.
 */

export const DEFAULT_CONTENT_WIDTH = 1200;

export const LAYOUT_CONTROLS = {
  width: { kind: "number", min: 560, max: 1920, step: 20, unit: "px" },
  spacing: { kind: "number", min: 0, max: 240, step: 8, unit: "px" },
} satisfies Record<string, NumberControl>;

/** Shown while the site hasn't set spacing: roughly what blocks use by default. */
export const DEFAULT_SPACING = 112;

const inBounds = (value: unknown, control: NumberControl) =>
  typeof value === "number" && Number.isFinite(value) && value >= control.min && value <= control.max;

export function sanitizeSiteLayout(raw: unknown): SiteLayout {
  const out: SiteLayout = {};
  if (typeof raw !== "object" || raw === null) return out;
  const r = raw as Record<string, unknown>;
  if (inBounds(r.width, LAYOUT_CONTROLS.width)) out.width = r.width as number;
  if (inBounds(r.spacing, LAYOUT_CONTROLS.spacing)) out.spacing = r.spacing as number;
  return out;
}

export function sanitizeSectionLayout(raw: unknown): SectionLayout | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const r = raw as Record<string, unknown>;
  const out: SectionLayout = {};
  if (inBounds(r.width, LAYOUT_CONTROLS.width)) out.width = r.width as number;
  if (inBounds(r.spaceTop, LAYOUT_CONTROLS.spacing)) out.spaceTop = r.spaceTop as number;
  if (inBounds(r.spaceBottom, LAYOUT_CONTROLS.spacing)) out.spaceBottom = r.spaceBottom as number;
  return Object.keys(out).length ? out : undefined;
}

/** Vertical space that shrinks on narrow pages. */
export function spaceValue(px: number): string {
  if (px <= 24) return `${px}px`;
  return `clamp(${Math.round(px * 0.5)}px, ${Math.round((px / 14.4) * 1000) / 1000}cqi, ${px}px)`;
}

/**
 * Padding above and below a block, from the site spacing and the section's own. It targets the
 * block's root (the wrapper's last child), so it works for blocks that set their own padding.
 */
export function sectionSpacingCss(
  sectionId: string,
  site: SiteLayout | undefined,
  section: SectionLayout | undefined,
): string {
  if (!isScopeId(sectionId)) return "";
  const s = sanitizeSiteLayout(site);
  const own = sanitizeSectionLayout(section) ?? {};
  const top = own.spaceTop ?? s.spacing;
  const bottom = own.spaceBottom ?? s.spacing;
  const decls: Record<string, string> = {};
  if (top !== undefined) decls["padding-top"] = spaceValue(top);
  if (bottom !== undefined) decls["padding-bottom"] = spaceValue(bottom);
  return cssRule(`[data-section-id="${sectionId}"] > :last-child`, decls);
}

/** Named type sizes blocks may use; responsive to the page width, not the window. */
export const TYPE_SCALE: Record<string, string> = {
  xs: "0.75rem",
  sm: "0.875rem",
  base: "1rem",
  lg: "clamp(1.0625rem, 1rem + 0.3cqi, 1.25rem)",
  xl: "clamp(1.25rem, 1.1rem + 0.6cqi, 1.5rem)",
  "2xl": "clamp(1.5rem, 1.2rem + 1.2cqi, 2rem)",
  "3xl": "clamp(1.875rem, 1.4rem + 1.8cqi, 2.625rem)",
  "4xl": "clamp(2.25rem, 1.5rem + 2.8cqi, 3.5rem)",
  "5xl": "clamp(2.75rem, 1.6rem + 4cqi, 4.5rem)",
  "6xl": "clamp(3.25rem, 1.6rem + 5.6cqi, 6rem)",
};

/** Variables that don't vary by section or site. */
export const LAYOUT_TOKENS: Record<string, string> = {
  "--page-gutter": "clamp(1.25rem, 5cqi, 4rem)",
  ...Object.fromEntries(Object.entries(TYPE_SCALE).map(([k, v]) => [`--text-${k}`, v])),
};
