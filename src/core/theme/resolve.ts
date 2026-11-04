import { contrastText, getLuminance, mixColors } from "./color";
import { fontStack } from "./fonts";
import { DEFAULT_CONTENT_WIDTH, sanitizeSiteLayout, spaceValue } from "./layout";
import { ELEMENT_ROLES, sanitizeElementStyle, shadowValue, type SlotValue } from "./slots";
import type {
  BlockTheme,
  BorderRadius,
  ButtonStyle,
  ColorMode,
  ElementRole,
  SectionOverrides,
  SiteTheme,
} from "./types";

export const otherMode = (mode: ColorMode): ColorMode => (mode === "dark" ? "light" : "dark");

/** The value of one site style prop: what the site set, else the role's usual value. */
export function siteStyleValue(
  theme: Pick<SiteTheme, "styles">,
  role: ElementRole,
  key: string,
): SlotValue {
  const set = sanitizeElementStyle(role, theme.styles?.[role])[key];
  return set ?? (ELEMENT_ROLES[role].fallback as Record<string, SlotValue>)[key];
}

/** Coarse values for legacy blocks that predate element styles. */
export function legacyShape(theme: Pick<SiteTheme, "styles">): {
  borderRadius: BorderRadius;
  buttonStyle: ButtonStyle;
} {
  const r = siteStyleValue(theme, "button", "radius");
  const radius = Array.isArray(r) ? r[0] : Number(r);
  return {
    borderRadius: radius <= 0 ? "sharp" : radius >= 20 ? "rounded" : "soft",
    buttonStyle: siteStyleValue(theme, "button", "variant") === "filled" ? "filled" : "outlined",
  };
}

/** The site theme as blocks see it outside any section (the page background, thumbnails). */
export function resolveSiteTheme(theme: SiteTheme): BlockTheme {
  const colors = { ...theme.palettes[theme.mode] };
  return { ...theme, colors, background: colors.background, ...legacyShape(theme) };
}

/**
 * Applies a section's background colour on top of the site theme. Text switches to the palette
 * of the mode that reads on that colour, so a dark band on a light site stays legible.
 */
export function resolveSectionTheme(theme: SiteTheme, overrides?: SectionOverrides): BlockTheme {
  const scheme = theme.brand?.schemes.find((s) => s.id === overrides?.scheme);
  if (scheme) theme = { ...theme, palettes: scheme.palettes };
  const color = overrides?.background?.color;
  if (!color) return resolveSiteTheme(theme);
  const mode: ColorMode = getLuminance(color) > 0.35 ? "light" : "dark";
  const colors = { ...theme.palettes[mode], background: color };
  return { ...theme, mode, colors, background: color, ...legacyShape(theme) };
}

const corners = (v: SlotValue) => (Array.isArray(v) ? v.map((n) => `${n}px`).join(" ") : `${v}px`);

function buttonVars(theme: BlockTheme): Record<string, string> {
  const { accent, primary } = theme.colors;
  const border = theme.mode === "dark" ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.14)";
  switch (siteStyleValue(theme, "button", "variant")) {
    case "outlined":
      return { "--button-bg": "transparent", "--button-fg": accent, "--button-border": accent };
    case "ghost":
      return { "--button-bg": "transparent", "--button-fg": primary, "--button-border": border };
    case "link":
      return {
        "--button-bg": "transparent",
        "--button-fg": accent,
        "--button-border": "transparent",
      };
    default:
      return {
        "--button-bg": accent,
        "--button-fg": contrastText(accent),
        "--button-border": accent,
      };
  }
}

/**
 * The theme as CSS custom properties, set on every section wrapper. Blocks built on variables
 * follow them; element styles (see `slots.ts`) cover blocks that don't.
 */
export function themeToCssVars(theme: BlockTheme, sectionWidth?: number): Record<string, string> {
  const dark = theme.mode === "dark";
  const layout = sanitizeSiteLayout(theme.layout);
  const style = (role: ElementRole, key: string) => siteStyleValue(theme, role, key);
  return {
    "--color-primary": theme.colors.primary,
    "--color-secondary": theme.colors.secondary,
    "--color-paragraph": theme.colors.paragraph,
    "--color-accent": theme.colors.accent,
    "--color-on-accent": contrastText(theme.colors.accent),
    "--color-bg": theme.background,
    "--section-bg": theme.background,
    "--color-surface": mixColors(
      theme.background,
      dark ? "#ffffff" : "#000000",
      dark ? 0.06 : 0.035,
    ),
    "--color-border": dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
    "--color-muted": dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.55)",
    "--font-heading": fontStack(theme.fonts.heading),
    "--font-body": fontStack(theme.fonts.body),
    "--radius-control": corners(style("button", "radius")),
    "--radius-card": corners(style("card", "radius")),
    "--radius-media": corners(style("image", "radius")),
    "--shadow-card": shadowValue(Number(style("card", "shadow"))),
    "--button-weight": String(style("button", "weight")),
    "--button-tracking": "0em",
    "--content-max": `${sectionWidth ?? layout.width ?? DEFAULT_CONTENT_WIDTH}px`,
    "--section-space":
      layout.spacing !== undefined ? spaceValue(layout.spacing) : "clamp(3.5rem, 9cqi, 8rem)",
    "--stack-gap": "clamp(1rem, 2.5cqi, 2rem)",
    ...buttonVars(theme),
  };
}
