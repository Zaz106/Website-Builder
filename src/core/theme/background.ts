import { assetIdOf, isSafeImageSrc, type AssetResolver } from "../blocks/media";
import { isHexColor, withAlpha } from "./color";
import type { BlockTheme, SectionBackground } from "./types";

/**
 * A section background as layers: a colour, then an optional image, overlay and gradient. Every
 * input is a named preset, a hex colour or a clamped number, so the CSS is bounded.
 * Copied verbatim into exports; keep it dependency-free.
 */

export const GRADIENTS = ["none", "glow", "aurora", "dusk", "mesh", "fade"] as const;
export const MAX_BLUR = 40;
export const MAX_OVERLAY = 90;
export const DEFAULT_OVERLAY_COLOR = "#000000";

const clamp = (n: unknown, min: number, max: number, fallback: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;

const inList = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (list as readonly string[]).includes(value);

/** Keeps only valid background keys; image sources must be safe and are otherwise dropped. */
export function sanitizeBackground(raw: unknown): SectionBackground | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const b = raw as Record<string, unknown>;
  const out: SectionBackground = {};
  if (typeof b.color === "string" && isHexColor(b.color)) out.color = b.color;
  if (typeof b.image === "string" && b.image && isSafeImageSrc(b.image)) out.image = b.image;
  for (const key of ["focalX", "focalY"] as const) {
    if (typeof b[key] === "number") out[key] = clamp(b[key], 0, 100, 50);
  }
  if (typeof b.overlay === "number") out.overlay = clamp(b.overlay, 0, MAX_OVERLAY, 0);
  if (typeof b.overlayColor === "string" && isHexColor(b.overlayColor)) out.overlayColor = b.overlayColor;
  if (typeof b.blur === "number") out.blur = clamp(b.blur, 0, MAX_BLUR, 0);
  if (inList(GRADIENTS, b.gradient)) out.gradient = b.gradient;
  if (typeof b.gradientAngle === "number") out.gradientAngle = clamp(b.gradientAngle, 0, 360, 180);
  return Object.keys(out).length ? out : undefined;
}

function gradientCss(preset: SectionBackground["gradient"], angle: number, theme: BlockTheme) {
  const accent = theme.colors.accent;
  const primary = theme.colors.primary;
  switch (preset) {
    case "glow":
      return `radial-gradient(120% 80% at 50% 0%, ${withAlpha(accent, 0.28)} 0%, transparent 60%)`;
    case "aurora":
      return [
        `radial-gradient(60% 70% at 15% 20%, ${withAlpha(accent, 0.3)} 0%, transparent 70%)`,
        `radial-gradient(50% 60% at 85% 30%, ${withAlpha(primary, 0.14)} 0%, transparent 70%)`,
        `linear-gradient(${angle}deg, ${withAlpha(accent, 0.08)}, transparent)`,
      ].join(",");
    case "dusk":
      return `linear-gradient(${angle}deg, ${withAlpha(accent, 0.42)} 0%, ${withAlpha(accent, 0.1)} 55%, transparent 100%)`;
    case "mesh":
      return [
        `radial-gradient(40% 50% at 10% 90%, ${withAlpha(accent, 0.28)} 0%, transparent 70%)`,
        `radial-gradient(45% 55% at 90% 10%, ${withAlpha(accent, 0.22)} 0%, transparent 70%)`,
        `radial-gradient(35% 45% at 60% 60%, ${withAlpha(primary, 0.1)} 0%, transparent 70%)`,
      ].join(",");
    case "fade":
      return `linear-gradient(${angle}deg, ${withAlpha(primary, 0.08)} 0%, transparent 100%)`;
    default:
      return null;
  }
}

export type BackgroundLayers = {
  /** The image layer: a safe `url()`, the point kept in view and a blur in px */
  image?: { url: string; position: string; blur: number };
  /** Overlay and gradient, top first, as one background-image list */
  overlay?: string;
};

/**
 * Layers to paint behind a section's content, or null when the colour alone is enough.
 * `resolveAsset` turns `asset:<id>` into a loadable URL (a data URL in the editor, a file path in
 * exports); an unknown or unsafe source drops the image rather than rendering it.
 */
export function backgroundLayers(
  background: SectionBackground | undefined,
  theme: BlockTheme,
  resolveAsset?: AssetResolver,
): BackgroundLayers | null {
  const bg = sanitizeBackground(background);
  if (!bg) return null;
  const layers: BackgroundLayers = {};

  let src = bg.image;
  const assetId = src ? assetIdOf(src) : null;
  if (assetId) src = resolveAsset?.(assetId);
  if (src && (assetId || isSafeImageSrc(src))) {
    layers.image = {
      url: `url("${src.replace(/["\\\n\r]/g, (c) => encodeURIComponent(c))}")`,
      position: `${bg.focalX ?? 50}% ${bg.focalY ?? 50}%`,
      blur: bg.blur ?? 0,
    };
  }

  const stack: string[] = [];
  if (bg.overlay && layers.image) {
    const tint = withAlpha(bg.overlayColor ?? DEFAULT_OVERLAY_COLOR, bg.overlay / 100);
    stack.push(`linear-gradient(${tint}, ${tint})`);
  }
  const gradient = gradientCss(bg.gradient, bg.gradientAngle ?? 180, theme);
  if (gradient) stack.push(gradient);
  if (stack.length) layers.overlay = stack.join(",");

  return layers.image || layers.overlay ? layers : null;
}
