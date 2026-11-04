import { contrastText, isHexColor } from "./color";
import { FONTS, fontStack, isFontName } from "./fonts";
import type { ElementRole, ElementStyle, SiteTheme } from "./types";

/**
 * Elements: the pieces of a block a user may style (its heading, buttons, cards, images...).
 * A block marks each piece with `data-slot="<name>"` and declares it with a role. The role
 * decides which bounded controls exist, and site settings style every element of a role at once.
 *
 * Cascade: block design → site style for the role → the section's style for that element.
 * Values become declarations scoped to one section and only exist when someone set them, so an
 * untouched block keeps its own design. Copied verbatim into exports; keep it dependency-free.
 */

export type StyleOption = { value: string; label: string };
export type EnumControl = { kind: "enum"; options: readonly StyleOption[] };
export type NumberControl = {
  kind: "number";
  min: number;
  max: number;
  step: number;
  unit: string;
};
export type ColorControl = { kind: "color"; options: readonly StyleOption[] };
/** One radius for every corner, or four (top-left, top-right, bottom-right, bottom-left) */
export type CornersControl = {
  kind: "corners";
  min: number;
  max: number;
  step: number;
  unit: string;
};
/** A focal point, 0–100 on each axis */
export type PointControl = { kind: "point" };
export type SlotControl =
  EnumControl | NumberControl | ColorControl | CornersControl | PointControl;
export type SlotValue = string | number | number[];

export type ButtonVariant = "filled" | "outlined" | "ghost" | "link";

export type SlotDef = {
  label: string;
  role: ElementRole;
  /** Content fields edited by this element; repeated fields use `items.title`. */
  fields?: readonly string[];
  /** A declared boolean content field controlling this optional element. */
  visibility?: string;
  /** The element repeats (a card in a list): one style applies to every item */
  repeats?: boolean;
  /** Restricts the role's controls; defaults to all of them */
  controls?: readonly string[];
  /**
   * Which site-wide styles for the role reach this element; defaults to all of them. A logo is
   * a heading for colour and font, but a site heading size would break the nav.
   */
  siteProps?: readonly string[];
  /** How a button looks before anyone styles it, so recolouring keeps its character */
  variant?: ButtonVariant;
};

type Declarations = Record<string, string>;
/** `self` targets the element, `img` an image directly inside it */
type ElementCss = { self?: Declarations; img?: Declarations; after?: Declarations };

type PropDef = {
  label: string;
  control: SlotControl;
  /** Composite props (button colours, card borders) are combined per role instead */
  css?: (value: SlotValue, role: ElementRole) => ElementCss;
};

const opts = (...pairs: [string, string][]): StyleOption[] =>
  pairs.map(([value, label]) => ({ value, label }));

const pick = <T>(map: Record<string, T>, key: SlotValue, fallback: T): T =>
  Object.prototype.hasOwnProperty.call(map, String(key)) ? map[String(key)] : fallback;

const round = (n: number) => Math.round(n * 1000) / 1000;

const TEXT_COLORS = opts(
  ["primary", "Headings"],
  ["secondary", "Subheadings"],
  ["paragraph", "Body text"],
  ["accent", "Accent"],
  ["background", "Background"],
  ["muted", "Muted"],
);

const FILL_COLORS = opts(
  ["none", "None"],
  ["surface", "Card"],
  ["background", "Background"],
  ["accent", "Accent"],
  ["primary", "Headings"],
);

const BORDER_COLORS = opts(["border", "Subtle"], ["primary", "Headings"], ["accent", "Accent"]);

const CASE = opts(
  ["none", "Aa"],
  ["uppercase", "AA"],
  ["lowercase", "aa"],
  ["capitalize", "Aa Aa"],
);

/** A palette reference or hex as a CSS value. */
export function colorValue(value: SlotValue): string {
  const v = String(value);
  if (isHexColor(v)) return v;
  switch (v) {
    case "none":
      return "transparent";
    case "surface":
      return "var(--color-surface)";
    case "background":
      return "var(--color-bg)";
    case "border":
      return "var(--color-border)";
    case "muted":
      return "var(--color-muted)";
    default:
      return `var(--color-${v})`;
  }
}

/** Readable text on a fill. */
function onColor(value: SlotValue): string {
  const v = String(value);
  if (isHexColor(v)) return contrastText(v);
  if (v === "accent") return "var(--color-on-accent)";
  if (v === "background" || v === "surface") return "var(--color-primary)";
  return "var(--color-bg)";
}

/** Font sizes are set at desktop width and scale down with the page, never below legible. */
export function fluidSize(px: number): string {
  if (px <= 20) return `${px}px`;
  const min = Math.max(16, Math.round(px * 0.6));
  return `clamp(${min}px, ${round(px / 14.4)}cqi, ${px}px)`;
}

/** Shadow strength 0–100 as a soft two-layer shadow. */
export function shadowValue(strength: number): string {
  if (strength <= 0) return "none";
  const s = Math.min(100, strength);
  const px = (n: number) => `${Math.round(n)}px`;
  return `0 ${px(s * 0.02 + 1)} ${px(s * 0.06 + 2)} rgba(0,0,0,${round(0.03 + s * 0.0006)}), 0 ${px(s * 0.24)} ${px(s * 0.64)} rgba(0,0,0,${round(0.04 + s * 0.0014)})`;
}

const cornersValue = (value: SlotValue) =>
  Array.isArray(value) ? value.map((n) => `${n}px`).join(" ") : `${value}px`;

export const ELEMENT_PROPS = {
  variant: {
    label: "Style",
    control: {
      kind: "enum",
      options: opts(
        ["filled", "Filled"],
        ["outlined", "Outline"],
        ["ghost", "Ghost"],
        ["link", "Link"],
      ),
    },
  },
  color: {
    label: "Colour",
    control: { kind: "color", options: TEXT_COLORS },
    css: (v, role): ElementCss => (role === "button" ? {} : { self: { color: colorValue(v) } }),
  },
  textColor: {
    label: "Text colour",
    control: { kind: "color", options: [{ value: "auto", label: "Automatic" }, ...TEXT_COLORS] },
  },
  fill: {
    label: "Fill",
    control: { kind: "color", options: FILL_COLORS },
  },
  font: {
    label: "Font",
    control: {
      kind: "enum",
      options: [
        ...opts(["heading", "Site heading"], ["body", "Site body"]),
        ...FONTS.map((font) => ({ value: font.name, label: font.name })),
      ],
    },
    css: (v) => ({
      self: {
        "font-family":
          v === "heading"
            ? "var(--font-heading)"
            : v === "body"
              ? "var(--font-body)"
              : fontStack(String(v)),
      },
    }),
  },
  size: {
    label: "Size",
    control: { kind: "number", min: 10, max: 120, step: 1, unit: "px" },
    css: (v) => ({ self: { "font-size": fluidSize(Number(v)) } }),
  },
  weight: {
    label: "Weight",
    control: { kind: "number", min: 300, max: 900, step: 100, unit: "" },
    css: (v) => ({ self: { "font-weight": String(v) } }),
  },
  lineHeight: {
    label: "Line height",
    control: { kind: "number", min: 0.9, max: 2.2, step: 0.05, unit: "" },
    css: (v) => ({ self: { "line-height": String(v) } }),
  },
  tracking: {
    label: "Letter spacing",
    control: { kind: "number", min: -0.05, max: 0.3, step: 0.01, unit: "em" },
    css: (v) => ({ self: { "letter-spacing": `${v}em` } }),
  },
  case: {
    label: "Case",
    control: { kind: "enum", options: CASE },
    css: (v) => ({ self: { "text-transform": String(v) } }),
  },
  align: {
    label: "Alignment",
    control: {
      kind: "enum",
      options: opts(["start", "Left"], ["center", "Centre"], ["end", "Right"]),
    },
    css: (v) => ({ self: { "text-align": String(v) } }),
  },
  underline: {
    label: "Underline",
    control: { kind: "enum", options: opts(["none", "None"], ["underline", "Always"]) },
    css: (v) => ({
      self: {
        "text-decoration": v === "underline" ? "underline" : "none",
        "text-underline-offset": "0.2em",
      },
    }),
  },
  radius: {
    label: "Corners",
    control: { kind: "corners", min: 0, max: 64, step: 1, unit: "px" },
    css: (v, role): ElementCss => ({
      self: {
        "border-radius": cornersValue(v),
        ...(role === "card" || role === "image" ? { overflow: "hidden" } : {}),
      },
      img: { "border-radius": cornersValue(v) },
    }),
  },
  padding: {
    label: "Padding",
    control: { kind: "number", min: 0, max: 64, step: 2, unit: "px" },
    css: (v, role): ElementCss => ({
      self: role === "button" ? { "padding-inline": `${v}px` } : { padding: `${v}px` },
    }),
  },
  height: {
    label: "Height",
    control: { kind: "number", min: 28, max: 72, step: 1, unit: "px" },
    css: (v) => ({
      self: {
        "min-height": `${v}px`,
        "padding-block": "0px",
        display: "inline-flex",
        "align-items": "center",
        "justify-content": "center",
      },
    }),
  },
  border: {
    label: "Border",
    control: { kind: "number", min: 0, max: 4, step: 0.5, unit: "px" },
  },
  borderColor: {
    label: "Border colour",
    control: { kind: "color", options: BORDER_COLORS },
  },
  shadow: {
    label: "Shadow",
    control: { kind: "number", min: 0, max: 100, step: 5, unit: "%" },
    css: (v) => ({ self: { "box-shadow": shadowValue(Number(v)) } }),
  },
  aspect: {
    label: "Aspect ratio",
    control: {
      kind: "enum",
      options: opts(
        ["auto", "Original"],
        ["1/1", "1:1"],
        ["4/3", "4:3"],
        ["3/2", "3:2"],
        ["16/9", "16:9"],
        ["3/4", "3:4"],
        ["4/5", "4:5"],
      ),
    },
    css: (v): ElementCss =>
      v === "auto"
        ? {}
        : {
            self: {
              "aspect-ratio": String(v).replace("/", " / "),
              height: "auto",
              "object-fit": "cover",
            },
            img: { width: "100%", height: "100%", "object-fit": "cover" },
          },
  },
  fit: {
    label: "Fit",
    control: { kind: "enum", options: opts(["cover", "Fill"], ["contain", "Fit"]) },
    css: (v) => ({ self: { "object-fit": String(v) }, img: { "object-fit": String(v) } }),
  },
  focal: {
    label: "Focal point",
    control: { kind: "point" },
    css: (v) => {
      const [x, y] = Array.isArray(v) ? v : [50, 50];
      const position = `${x}% ${y}%`;
      return { self: { "object-position": position }, img: { "object-position": position } };
    },
  },
  filter: {
    label: "Filter",
    control: {
      kind: "enum",
      options: opts(
        ["none", "None"],
        ["grayscale", "Mono"],
        ["sepia", "Warm"],
        ["muted", "Muted"],
        ["contrast", "Punchy"],
      ),
    },
    css: (v) => ({
      self: {
        filter: pick(
          {
            none: "none",
            grayscale: "grayscale(1)",
            sepia: "sepia(0.45)",
            muted: "saturate(0.55) brightness(1.04)",
            contrast: "contrast(1.15) saturate(1.1)",
          },
          v,
          "none",
        ),
      },
    }),
  },
  opacity: {
    label: "Opacity",
    control: { kind: "number", min: 10, max: 100, step: 5, unit: "%" },
    css: (v) => ({ self: { opacity: String(Number(v) / 100) } }),
  },
  tint: {
    label: "Tint",
    control: { kind: "number", min: 0, max: 90, step: 1, unit: "%" },
    css: (v) => ({
      self: { position: "relative", isolation: "isolate", overflow: "hidden" },
      after: {
        content: '""',
        position: "absolute",
        inset: "0",
        background: "#000000",
        "pointer-events": "none",
        opacity: String(Number(v) / 100),
        "z-index": "1",
      },
    }),
  },
  tintColor: {
    label: "Tint colour",
    control: { kind: "color", options: FILL_COLORS },
    css: (v) => ({ after: { background: colorValue(v) } }),
  },
} satisfies Record<string, PropDef>;

export type ElementProp = keyof typeof ELEMENT_PROPS;

type RoleDef = {
  label: string;
  /** Heading of the role's group in site settings */
  plural: string;
  props: readonly ElementProp[];
  /** Narrower bounds than the prop's own */
  bounds?: Partial<Record<ElementProp, [number, number]>>;
  /** What the inspector shows while nothing is set (the typical block design) */
  fallback: Partial<Record<ElementProp, SlotValue>>;
};

const TEXT: readonly ElementProp[] = [
  "color",
  "font",
  "size",
  "weight",
  "lineHeight",
  "tracking",
  "case",
  "align",
];

export const ELEMENT_ROLES: Record<ElementRole, RoleDef> = {
  heading: {
    label: "Heading",
    plural: "Headings",
    props: TEXT,
    bounds: { size: [20, 120] },
    fallback: {
      color: "primary",
      font: "heading",
      size: 48,
      weight: 600,
      lineHeight: 1.1,
      tracking: -0.02,
      case: "none",
      align: "start",
    },
  },
  subheading: {
    label: "Subheading",
    plural: "Subheadings",
    props: TEXT,
    bounds: { size: [13, 48] },
    fallback: {
      color: "secondary",
      font: "heading",
      size: 20,
      weight: 600,
      lineHeight: 1.3,
      tracking: 0,
      case: "none",
      align: "start",
    },
  },
  body: {
    label: "Body text",
    plural: "Body text",
    props: TEXT,
    bounds: { size: [12, 28] },
    fallback: {
      color: "paragraph",
      font: "body",
      size: 17,
      weight: 400,
      lineHeight: 1.6,
      tracking: 0,
      case: "none",
      align: "start",
    },
  },
  pill: {
    label: "Pill",
    plural: "Pills",
    props: ["color", "fill", "font", "size", "weight", "tracking", "case", "radius"],
    bounds: { size: [10, 20], radius: [0, 40] },
    fallback: {
      color: "accent",
      fill: "none",
      font: "body",
      size: 13,
      weight: 500,
      tracking: 0.08,
      case: "uppercase",
      radius: 40,
    },
  },
  link: {
    label: "Link",
    plural: "Links",
    props: ["color", "font", "size", "weight", "tracking", "case", "underline"],
    bounds: { size: [11, 24] },
    fallback: {
      color: "paragraph",
      font: "body",
      size: 15,
      weight: 500,
      tracking: 0,
      case: "none",
      underline: "none",
    },
  },
  button: {
    label: "Button",
    plural: "Buttons",
    props: [
      "variant",
      "color",
      "textColor",
      "font",
      "size",
      "weight",
      "case",
      "radius",
      "padding",
      "height",
      "shadow",
    ],
    bounds: { size: [11, 24], radius: [0, 40], padding: [0, 64], height: [28, 72] },
    fallback: {
      variant: "filled",
      color: "accent",
      textColor: "auto",
      font: "body",
      size: 15,
      weight: 500,
      case: "none",
      radius: 8,
      padding: 24,
      height: 46,
      shadow: 0,
    },
  },
  card: {
    label: "Card",
    plural: "Cards",
    props: ["fill", "radius", "border", "borderColor", "shadow", "padding"],
    bounds: { radius: [0, 48] },
    fallback: {
      fill: "surface",
      radius: 12,
      border: 1,
      borderColor: "border",
      shadow: 0,
      padding: 24,
    },
  },
  image: {
    label: "Image",
    plural: "Images",
    props: ["radius", "shadow", "aspect", "fit", "focal", "opacity", "tint", "tintColor"],
    fallback: {
      radius: 12,
      shadow: 0,
      aspect: "auto",
      fit: "cover",
      focal: [50, 50],
      opacity: 100,
      tint: 0,
      tintColor: "#000000",
    },
  },
};

export const ROLE_ORDER: readonly ElementRole[] = [
  "heading",
  "subheading",
  "body",
  "pill",
  "link",
  "button",
  "card",
  "image",
];

export function isElementRole(value: unknown): value is ElementRole {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(ELEMENT_ROLES, value);
}

function isElementProp(key: string): key is ElementProp {
  return Object.prototype.hasOwnProperty.call(ELEMENT_PROPS, key);
}

export type ElementControl = { key: ElementProp; label: string; control: SlotControl };

/** The controls a role offers, with its bounds applied and narrowed to what a slot allows. */
export function roleControls(role: ElementRole, def?: SlotDef): ElementControl[] {
  const spec = ELEMENT_ROLES[role];
  const keys = def?.controls ? spec.props.filter((k) => def.controls!.includes(k)) : spec.props;
  return keys.map((key) => {
    const prop: PropDef = ELEMENT_PROPS[key];
    const bounds = spec.bounds?.[key];
    const control =
      bounds && (prop.control.kind === "number" || prop.control.kind === "corners")
        ? { ...prop.control, min: bounds[0], max: bounds[1] }
        : prop.control;
    return { key, label: prop.label, control };
  });
}

/** The controls a declared slot offers. */
export function slotControls(def: SlotDef): ElementControl[] {
  return roleControls(def.role, def);
}

/** The value shown while a prop is unset. */
export function fallbackValue(role: ElementRole, key: ElementProp, def?: SlotDef): SlotValue {
  if (key === "variant" && def?.variant) return def.variant;
  const value = ELEMENT_ROLES[role].fallback[key];
  if (value !== undefined) return value;
  const control: SlotControl = ELEMENT_PROPS[key].control;
  return control.kind === "number" || control.kind === "corners" ? control.min : "";
}

const inRange = (n: unknown, min: number, max: number) =>
  typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;

export function isValidSlotValue(control: SlotControl, value: unknown): boolean {
  switch (control.kind) {
    case "enum":
      return (
        typeof value === "string" &&
        (control.options.some((o) => o.value === value) ||
          (control === ELEMENT_PROPS.font.control && isFontName(value)))
      );
    case "number":
      return inRange(value, control.min, control.max);
    case "color":
      return (
        typeof value === "string" &&
        (isHexColor(value) || control.options.some((o) => o.value === value))
      );
    case "corners":
      return Array.isArray(value)
        ? value.length === 4 && value.every((n) => inRange(n, control.min, control.max))
        : inRange(value, control.min, control.max);
    case "point":
      return Array.isArray(value) && value.length === 2 && value.every((n) => inRange(n, 0, 100));
  }
}

/** Keeps only props the role (and slot) allows, with values in bounds. */
export function sanitizeElementStyle(role: ElementRole, raw: unknown, def?: SlotDef): ElementStyle {
  const clean: ElementStyle = {};
  if (typeof raw !== "object" || raw === null) return clean;
  for (const { key, control } of roleControls(role, def)) {
    const value = (raw as Record<string, unknown>)[key];
    if (value !== undefined && isValidSlotValue(control, value)) clean[key] = value as SlotValue;
  }
  return clean;
}

/** Site styles: known roles only, each sanitised. */
export function sanitizeSiteStyles(raw: unknown): Partial<Record<ElementRole, ElementStyle>> {
  const result: Partial<Record<ElementRole, ElementStyle>> = {};
  if (typeof raw !== "object" || raw === null) return result;
  for (const [role, style] of Object.entries(raw)) {
    if (!isElementRole(role)) continue;
    const clean = sanitizeElementStyle(role, style);
    if (Object.keys(clean).length) result[role] = clean;
  }
  return result;
}

/** The site style for a role as it applies to one element (see `SlotDef.siteProps`). */
export function siteStyleFor(def: SlotDef, site: SiteTheme["styles"] | undefined): ElementStyle {
  const style = sanitizeElementStyle(def.role, site?.[def.role], def);
  if (!def.siteProps) return style;
  return Object.fromEntries(Object.entries(style).filter(([key]) => def.siteProps!.includes(key)));
}

/** Keeps only slots the block declares, props their role allows and values in bounds. */
export function sanitizeSlotStyles(
  raw: unknown,
  declared: Record<string, SlotDef> | undefined,
): Record<string, ElementStyle> {
  const result: Record<string, ElementStyle> = {};
  if (!declared || typeof raw !== "object" || raw === null) return result;
  for (const [name, style] of Object.entries(raw)) {
    const def = declared[name];
    if (!def || !isElementRole(def.role)) continue;
    const clean = sanitizeElementStyle(def.role, style, def);
    if (Object.keys(clean).length) result[name] = clean;
  }
  return result;
}

function buttonDeclarations(style: ElementStyle, def?: SlotDef): Declarations {
  if (style.variant === undefined && style.color === undefined && style.textColor === undefined)
    return {};
  const variant = String(style.variant ?? def?.variant ?? "filled");
  const fill = style.color !== undefined ? colorValue(style.color) : "var(--color-accent)";
  const text =
    style.textColor !== undefined && style.textColor !== "auto"
      ? colorValue(style.textColor)
      : undefined;
  switch (variant) {
    case "outlined":
      return {
        background: "transparent",
        color: text ?? fill,
        border: `1.5px solid ${fill}`,
        "text-decoration": "none",
      };
    case "ghost":
      return {
        background: "transparent",
        color: text ?? (style.color !== undefined ? fill : "var(--color-primary)"),
        border: "1.5px solid var(--color-border)",
        "text-decoration": "none",
      };
    case "link":
      return {
        background: "transparent",
        color: text ?? fill,
        "border-color": "transparent",
        "padding-inline": "0px",
        "min-height": "0px",
        "text-decoration": "underline",
        "text-underline-offset": "0.25em",
      };
    default:
      return {
        background: fill,
        color: text ?? onColor(style.color ?? "accent"),
        border: `1.5px solid ${fill}`,
        "text-decoration": "none",
      };
  }
}

function cardDeclarations(style: ElementStyle): Declarations {
  const decls: Declarations = {};
  if (style.fill !== undefined) decls.background = colorValue(style.fill);
  const color =
    style.borderColor !== undefined ? colorValue(style.borderColor) : "var(--color-border)";
  if (style.border !== undefined) decls.border = `${style.border}px solid ${color}`;
  else if (style.borderColor !== undefined) decls["border-color"] = color;
  return decls;
}

function pillDeclarations(style: ElementStyle): Declarations {
  if (style.fill === undefined) return {};
  if (style.fill === "none") return { background: "transparent" };
  return {
    background: colorValue(style.fill),
    display: "inline-block",
    padding: "0.35em 0.85em",
    ...(style.radius === undefined ? { "border-radius": "999px" } : {}),
  };
}

/** Declarations for one element's style; pure and bounded by the registries above. */
export function elementDeclarations(
  role: ElementRole,
  style: ElementStyle,
  def?: SlotDef,
): ElementCss {
  const self: Declarations = {};
  const img: Declarations = {};
  const after: Declarations = {};
  for (const [key, value] of Object.entries(style)) {
    if (!isElementProp(key)) continue;
    const prop: PropDef = ELEMENT_PROPS[key];
    const css = prop.css?.(value, role);
    Object.assign(self, css?.self);
    Object.assign(img, css?.img);
    Object.assign(after, css?.after);
  }
  if (role === "button") Object.assign(self, buttonDeclarations(style, def));
  if (role === "card") Object.assign(self, cardDeclarations(style));
  if (role === "pill") Object.assign(self, pillDeclarations(style));
  return { self, img, after };
}

const SLOT_NAME = /^[A-Za-z][A-Za-z0-9_-]{0,40}$/;
const SCOPE_ID = /^[A-Za-z0-9_-]{1,64}$/;

export function isScopeId(id: string): boolean {
  return SCOPE_ID.test(id);
}

export const cssRule = (selector: string, decls: Declarations) => {
  const body = Object.entries(decls)
    .map(([prop, value]) => `${prop}:${value} !important`)
    .join(";");
  return body ? `${selector}{${body}}` : "";
};

/**
 * CSS for one section's elements, scoped to `[data-section-id="<id>"]`: the site style for each
 * element's role, then the section's own style for that element. Every value comes from a
 * declared, validated control, so the output is bounded by construction; declarations are
 * `!important` because they were set explicitly and must beat the block's own styles.
 */
export function elementStylesCss(
  sectionId: string,
  declared: Record<string, SlotDef> | undefined,
  site: SiteTheme["styles"] | undefined,
  slots: Record<string, ElementStyle> | undefined,
): string {
  if (!declared || !SCOPE_ID.test(sectionId)) return "";
  const rules: string[] = [];
  for (const [name, def] of Object.entries(declared)) {
    if (!SLOT_NAME.test(name) || !isElementRole(def.role)) continue;
    const style = {
      ...siteStyleFor(def, site),
      ...sanitizeElementStyle(def.role, slots?.[name], def),
    };
    if (!Object.keys(style).length) continue;
    const selector = `[data-section-id="${sectionId}"] [data-slot="${name}"]`;
    const { self, img, after } = elementDeclarations(def.role, style, def);
    rules.push(
      cssRule(selector, self ?? {}),
      cssRule(`${selector} > img`, img ?? {}),
      cssRule(`${selector}::after`, after ?? {}),
    );
  }
  return rules.filter(Boolean).join("\n");
}
