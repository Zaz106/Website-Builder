import { sanitizeBackground } from "./background";
import { sanitizeSectionLayout } from "./layout";
import { sanitizeSlotStyles, type SlotDef } from "./slots";
import type { SectionOverrides } from "./types";

/**
 * Keeps only overrides the registries allow: bounded background layers, layout within range and
 * styles for the elements this block declares. Undefined when nothing is left.
 */
export function sanitizeOverrides(
  raw: unknown,
  slots?: Record<string, SlotDef>,
  root?: { background?: boolean; spacing?: boolean; width?: boolean },
): SectionOverrides | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const o = raw as Record<string, unknown>;
  const out: SectionOverrides = {};
  if (typeof o.scheme === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(o.scheme)) out.scheme = o.scheme;
  const background = sanitizeBackground(o.background);
  if (background && root?.background !== false) out.background = background;
  const layout = sanitizeSectionLayout(o.layout);
  if (layout) {
    if (root?.width === false) delete layout.width;
    if (root?.spacing === false) {
      delete layout.spaceTop;
      delete layout.spaceBottom;
    }
    if (Object.keys(layout).length) out.layout = layout;
  }
  const slotStyles = sanitizeSlotStyles(o.slots, slots);
  if (Object.keys(slotStyles).length) out.slots = slotStyles;
  return Object.keys(out).length ? out : undefined;
}
