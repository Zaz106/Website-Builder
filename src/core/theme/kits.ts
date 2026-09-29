import type { ColorMode, ElementRole, ElementStyle, FontPair, PaletteColors, SiteLayout } from "./types";

/**
 * Style kits: complete starting points for the design system — palettes for both modes, a font
 * pairing, and the element styles that give a site its character (buttons, cards, images, type).
 * Applying a kit resets the site theme; sections keep their own styles.
 */
export type StyleKit = {
  name: string;
  description: string;
  palettes: Record<ColorMode, PaletteColors>;
  fonts: FontPair;
  showBadge: boolean;
  styles: Partial<Record<ElementRole, ElementStyle>>;
  layout: SiteLayout;
};

/** The accent most blocks were designed around. */
export const DEFAULT_ACCENT = "#2563eb";

export const KITS: readonly StyleKit[] = [
  {
    name: "Studio",
    description: "Friendly and polished: pill buttons, soft cards, confident type.",
    palettes: {
      light: { primary: "#0f172a", secondary: "#64748b", paragraph: "#475569", accent: DEFAULT_ACCENT, background: "#ffffff" },
      dark: { primary: "#f1f5f9", secondary: "#94a3b8", paragraph: "#a8b3c4", accent: "#60a5fa", background: "#0b1020" },
    },
    fonts: { heading: "Plus Jakarta Sans", body: "Plus Jakarta Sans" },
    showBadge: true,
    styles: {
      button: { radius: 40, weight: 600 },
      card: { radius: 16, shadow: 20 },
      image: { radius: 16 },
    },
    layout: {},
  },
  {
    name: "Minimal",
    description: "Quiet monochrome, square corners and plenty of air.",
    palettes: {
      light: { primary: "#111111", secondary: "#8a8a8a", paragraph: "#555555", accent: "#111111", background: "#ffffff" },
      dark: { primary: "#f2f2f2", secondary: "#8a8a8a", paragraph: "#a3a3a3", accent: "#f2f2f2", background: "#0b0b0b" },
    },
    fonts: { heading: "Inter", body: "Inter" },
    showBadge: false,
    styles: {
      button: { radius: 0, weight: 500 },
      card: { radius: 0, shadow: 0 },
      image: { radius: 0 },
      heading: { weight: 500 },
    },
    layout: { spacing: 144 },
  },
  {
    name: "Editorial",
    description: "Magazine feel: serif headlines, warm paper, narrow columns.",
    palettes: {
      light: { primary: "#1c1917", secondary: "#78716c", paragraph: "#44403c", accent: "#b91c1c", background: "#faf7f2" },
      dark: { primary: "#f5f0e8", secondary: "#a8a29e", paragraph: "#c4bdb4", accent: "#f87171", background: "#141210" },
    },
    fonts: { heading: "Playfair Display", body: "Inter" },
    showBadge: true,
    styles: {
      button: { radius: 2, case: "uppercase", weight: 600, size: 13 },
      card: { radius: 2, shadow: 0 },
      image: { radius: 0 },
      heading: { weight: 500, tracking: -0.03 },
    },
    layout: { width: 1120, spacing: 144 },
  },
  {
    name: "Luxury",
    description: "Restrained and spacious: fine serifs, gold accents, wide margins.",
    palettes: {
      light: { primary: "#1a1714", secondary: "#9a8b76", paragraph: "#5c544b", accent: "#a8834a", background: "#f8f5f0" },
      dark: { primary: "#f3ede3", secondary: "#9a8b76", paragraph: "#b5ab9e", accent: "#c9a56b", background: "#0e0d0b" },
    },
    fonts: { heading: "Playfair Display", body: "Raleway" },
    showBadge: true,
    styles: {
      button: { radius: 0, case: "uppercase", weight: 500, padding: 36 },
      card: { radius: 0, border: 0, shadow: 0 },
      image: { radius: 0 },
      heading: { weight: 400, tracking: 0 },
    },
    layout: { width: 1440, spacing: 176 },
  },
  {
    name: "Technical",
    description: "Tight and precise: grotesk type, sharp cards, compact rhythm.",
    palettes: {
      light: { primary: "#0a0a0a", secondary: "#52525b", paragraph: "#3f3f46", accent: "#0891b2", background: "#ffffff" },
      dark: { primary: "#fafafa", secondary: "#a1a1aa", paragraph: "#a1a1aa", accent: "#22d3ee", background: "#09090b" },
    },
    fonts: { heading: "Space Grotesk", body: "Inter" },
    showBadge: false,
    styles: {
      button: { radius: 6, weight: 500, size: 14 },
      card: { radius: 8, shadow: 0 },
      image: { radius: 8 },
      heading: { weight: 600, tracking: -0.035 },
    },
    layout: { spacing: 88 },
  },
  {
    name: "Organic",
    description: "Calm and natural: soft serif headings, sage greens, cream surfaces.",
    palettes: {
      light: { primary: "#1f2a1f", secondary: "#6b7a68", paragraph: "#4a5647", accent: "#4d7c5a", background: "#fbfaf6" },
      dark: { primary: "#eef2ea", secondary: "#9aa897", paragraph: "#b3bfb0", accent: "#86b594", background: "#0f130f" },
    },
    fonts: { heading: "Lora", body: "DM Sans" },
    showBadge: true,
    styles: {
      button: { radius: 12, weight: 500 },
      card: { radius: 20, border: 0, shadow: 20 },
      image: { radius: 20 },
      heading: { weight: 500 },
    },
    layout: { spacing: 144 },
  },
];

export function findKit(name: string | undefined): StyleKit | undefined {
  return name ? KITS.find((k) => k.name === name) : undefined;
}
