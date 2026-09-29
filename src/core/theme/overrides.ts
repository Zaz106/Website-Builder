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
): SectionOverrides | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const o = raw as Record<string, unknown>;
  const out: SectionOverrides = {};
  const background = sanitizeBackground(o.background);
  if (background) out.background = background;
  const layout = sanitizeSectionLayout(o.layout);
  if (layout) out.layout = layout;
  const slotStyles = sanitizeSlotStyles(o.slots, slots);
  if (Object.keys(slotStyles).length) out.slots = slotStyles;
  return Object.keys(out).length ? out : undefined;
}
