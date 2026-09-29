import { contrastText, type BorderRadius, type ColorMode } from "@/core/theme";

/*
 * Inline-style helpers used by the legacy blocks. They return the CSS variables set on every
 * section wrapper, so legacy blocks follow the site palette and section backgrounds too.
 * New blocks should use the variables directly (var(--color-accent), var(--radius-control), ...).
 */

type ModeValue = (mode?: ColorMode) => string;

/** Kept keyed by the coarse corner style so legacy call sites read unchanged. */
export const RADIUS: Record<BorderRadius, string> = {
  sharp: "var(--radius-control)",
  soft: "var(--radius-control)",
  rounded: "var(--radius-control)",
};

export const RADIUS_CARD: Record<BorderRadius, string> = {
  sharp: "var(--radius-card)",
  soft: "var(--radius-card)",
  rounded: "var(--radius-card)",
};

export { contrastText };

export const themeBg: ModeValue = () => "var(--section-bg)";

export const themeCardBg: ModeValue = () => "var(--color-surface)";

export const themeBorder: ModeValue = () => "var(--color-border)";

export const themeMutedText: ModeValue = () => "var(--color-muted)";

export const themeSubtleText: ModeValue = () => "var(--color-muted)";

export function buttonStyles(_theme?: unknown) {
  return {
    background: "var(--button-bg)",
    color: "var(--button-fg)",
    border: "1.5px solid var(--button-border)",
    borderRadius: "var(--radius-control)",
    fontWeight: "var(--button-weight)",
    letterSpacing: "var(--button-tracking)",
  } as const;
}

export function ghostButtonStyles(_mode?: ColorMode, _borderRadius?: BorderRadius) {
  return {
    background: "transparent",
    color: "var(--color-primary)",
    border: "1.5px solid var(--color-border)",
    borderRadius: "var(--radius-control)",
  } as const;
}
