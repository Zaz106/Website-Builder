export type PaletteColors = {
  /** Headings and primary text */
  primary: string;
  /** Sub-headings and secondary text */
  secondary: string;
  /** Body copy */
  paragraph: string;
  /** Buttons, highlights and decorative elements */
  accent: string;
  /** The page background */
  background: string;
};

export type ColorMode = "light" | "dark";
/** Coarse corner style, derived from the site button radius for legacy blocks. */
export type BorderRadius = "sharp" | "soft" | "rounded";
/** Coarse button style, derived from the site button variant for legacy blocks. */
export type ButtonStyle = "filled" | "outlined";

export type FontPair = {
  heading: string;
  body: string;
};

/**
 * What an element of a block is. Site settings style every element of a role at once; a section
 * styles its own elements. The role decides which controls exist (see `slots.ts`).
 */
export type ElementRole =
  "heading" | "subheading" | "body" | "pill" | "link" | "button" | "card" | "image";

/** Style values for one role or element, keyed by the props in `ELEMENT_PROPS`. */
export type ElementStyle = Record<string, string | number | number[]>;
/** @deprecated use ElementStyle */
export type SlotStyle = ElementStyle;

/** Site-wide layout: content width and section spacing, in px at desktop width. */
export type SiteLayout = { width?: number; spacing?: number };

/**
 * Site-wide design system. This is the website's theme, never the editor's appearance.
 * `styles` only holds what the user (or a kit) set; anything unset keeps the block's own design.
 */
export type SiteTheme = {
  brand?: {
    logos: { light: { src: string; alt: string }; dark: { src: string; alt: string } };
    families: string[];
    fontWeights?: Record<string, number[]>;
    activeThemeId?: string;
    themes?: {
      id: string;
      name: string;
      palettes: Record<ColorMode, PaletteColors>;
      fonts: FontPair;
    }[];
    schemes: { id: string; name: string; palettes: Record<ColorMode, PaletteColors> }[];
  };
  mode: ColorMode;
  /** One palette per mode; the site shows `palettes[mode]` */
  palettes: Record<ColorMode, PaletteColors>;
  fonts: FontPair;
  /** Small eyebrow labels above headings in blocks that support them */
  showBadge: boolean;
  styles: Partial<Record<ElementRole, ElementStyle>>;
  layout: SiteLayout;
  /** Style kit the theme was last reset to, for highlighting in the kit picker */
  kit?: string;
};

export type GradientPreset = "none" | "glow" | "aurora" | "dusk" | "mesh" | "fade";

/** A section's background as a small layer stack. Every value is named or clamped. */
export type SectionBackground = {
  /** Replaces the site background; text switches palette to stay readable */
  color?: string;
  /** Image behind the content: an `asset:<id>` reference, a site path or an http(s) URL */
  image?: string;
  /** Point of the image kept in view, 0–100 on each axis */
  focalX?: number;
  focalY?: number;
  /** Tints the image so text stays readable, 0–90 */
  overlay?: number;
  overlayColor?: string;
  /** Image blur in px, 0–40 */
  blur?: number;
  gradient?: GradientPreset;
  /** Gradient direction in degrees, 0–360 */
  gradientAngle?: number;
};

/** A section's layout, in px at desktop width. */
export type SectionLayout = { width?: number; spaceTop?: number; spaceBottom?: number };

/**
 * Bounded, per-section design overrides. Users get creative control without being able to break
 * the responsive system with arbitrary CSS: every key is declared in a registry with its bounds.
 */
export type SectionOverrides = {
  scheme?: string;
  background?: SectionBackground;
  layout?: SectionLayout;
  /** Styles for the named elements (slots) the block declares */
  slots?: Record<string, ElementStyle>;
};

/**
 * The theme a block receives: the site theme with this section's background applied, the palette
 * that stays readable on it, and the coarse fields legacy blocks still read.
 */
export type BlockTheme = SiteTheme & {
  colors: PaletteColors;
  /** The section's background colour */
  background: string;
  borderRadius: BorderRadius;
  buttonStyle: ButtonStyle;
};
