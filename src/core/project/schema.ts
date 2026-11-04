import { z } from "zod";
import { isValidAsset } from "./assets";
import { CURRENT_SCHEMA_VERSION } from "./types";
const identifier = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, "Invalid identifier");

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Expected a #rrggbb colour");

export const paletteSchema = z.object({
  primary: hex,
  secondary: hex,
  paragraph: hex,
  accent: hex,
  background: hex,
});

export const colorModeSchema = z.enum(["light", "dark"]);
const fontName = z.string().regex(/^[A-Za-z][A-Za-z0-9 -]{0,79}$/, "Invalid font family");
const brandImage = z.object({ src: z.string(), alt: z.string().max(500) });
export const brandSchema = z
  .object({
    activeThemeId: identifier.optional(),
    themes: z
      .array(
        z.object({
          id: identifier,
          name: z.string().trim().min(1).max(40),
          palettes: z.object({ light: paletteSchema, dark: paletteSchema }),
          fonts: z.object({ heading: fontName, body: fontName }),
        }),
      )
      .min(1)
      .max(3)
      .refine(
        (v) => new Set(v.map((t) => t.id)).size === v.length,
        "Choose unique theme identifiers",
      )
      .optional(),
    logos: z.object({ light: brandImage, dark: brandImage }),
    families: z
      .array(fontName)
      .min(1)
      .max(3)
      .refine((v) => new Set(v).size === v.length, "Choose unique font families"),
    fontWeights: z
      .record(fontName, z.array(z.number().int().min(100).max(900)).min(1).max(9))
      .optional(),
    schemes: z
      .array(
        z.object({
          id: identifier,
          name: z.string().trim().min(1).max(40),
          palettes: z.object({ light: paletteSchema, dark: paletteSchema }),
        }),
      )
      .max(3)
      .refine(
        (v) => new Set(v.map((s) => s.id)).size === v.length,
        "Choose unique scheme identifiers",
      ),
  })
  .refine(
    (brand) => !brand.activeThemeId || brand.themes?.some((t) => t.id === brand.activeThemeId),
    "Active theme must exist",
  );

const styleValue = z.union([z.string(), z.number(), z.array(z.number())]);
/** Shape only; values are checked against the element registry (see `slots.ts`). */
export const elementStyleSchema = z.record(z.string(), styleValue);
const layoutValues = z.record(z.string(), z.number());

export const siteThemeSchema = z.object({
  brand: brandSchema.optional(),
  mode: colorModeSchema,
  palettes: z.object({ light: paletteSchema, dark: paletteSchema }),
  fonts: z.object({ heading: z.string().min(1), body: z.string().min(1) }),
  showBadge: z.boolean(),
  styles: z.record(z.string(), elementStyleSchema),
  layout: layoutValues,
  kit: z.string().optional(),
});

/**
 * Shape only. Background, layout and element values are bounded by registries (backgrounds,
 * layout, the block's declared slots) and sanitised by commands and on load.
 */
export const sectionOverridesSchema = z.object({
  scheme: identifier.optional(),
  background: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
  layout: layoutValues.optional(),
  slots: z.record(z.string(), elementStyleSchema).optional(),
});

const interactionSchema = z.object({
  source: z.string(),
  event: z.enum(["click", "submit"]),
  action: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("navigate"), pageId: z.string() }),
    z.object({ kind: z.literal("scrollTo"), sectionId: z.string() }),
    z.object({ kind: z.literal("flow"), flowId: z.string() }),
  ]),
});

export const sectionSchema = z.object({
  id: identifier,
  type: z.string().min(1),
  variant: z.string().min(1),
  version: z.number().int().positive(),
  props: z.record(z.string(), z.unknown()),
  overrides: sectionOverridesSchema.optional(),
  hidden: z.boolean().optional(),
  name: z.string().optional(),
  interactions: z.array(interactionSchema).optional(),
  sharedId: z.string().min(1).optional(),
});

const sharedSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.string().min(1),
  variant: z.string().min(1),
  version: z.number().int().positive(),
  props: z.record(z.string(), z.unknown()),
  overrides: sectionOverridesSchema.optional(),
});

export const slugSchema = z
  .string()
  .regex(/^$|^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes");

export const pageSchema = z.object({
  id: identifier,
  name: z.string().min(1),
  slug: slugSchema,
  seo: z.object({ title: z.string(), description: z.string() }),
  sections: z.array(sectionSchema),
});

/** Shape only; saved documents are loaded leniently and bad assets pruned (see pruneAssets). */
const imageShape = z.object({
  id: z.string(),
  type: z.literal("image"),
  filename: z.string(),
  mimeType: z.string(),
  width: z.number(),
  height: z.number(),
  alt: z.string(),
  src: z.string(),
  focalPoint: z.object({ x: z.number(), y: z.number() }).optional(),
});
const assetShape = z.discriminatedUnion("type", [
  imageShape,
  z.object({
    id: identifier,
    type: z.literal("file"),
    filename: z.string(),
    mimeType: z.literal("application/octet-stream"),
    src: z.string(),
    bytes: z.number().int().positive().max(2_000_000),
  }),
  z.object({
    id: identifier,
    type: z.literal("video"),
    filename: z.string().min(1).max(100),
    provider: z.literal("youtube"),
    videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
    src: z.string(),
  }),
]);

/** An asset arriving in a command: must pass every content check, not just the shape. */
export const assetSchema = assetShape.refine(isValidAsset, {
  message: "Invalid library asset",
});

export const projectSchema = z
  .object({
    schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
    id: z.string().min(1),
    name: z.string().min(1),
    createdAt: z.string(),
    updatedAt: z.string(),
    theme: siteThemeSchema,
    pages: z.array(pageSchema).min(1),
    assets: z.record(z.string(), assetShape),
    shared: z.record(z.string(), sharedSchema),
  })
  .superRefine((project, ctx) => {
    const slugs = new Set<string>();
    const ids = new Set<string>();
    for (const page of project.pages) {
      for (const entity of [page, ...page.sections]) {
        if (ids.has(entity.id))
          ctx.addIssue({ code: "custom", message: `Duplicate identifier "${entity.id}"` });
        ids.add(entity.id);
      }
      if (slugs.has(page.slug)) {
        ctx.addIssue({ code: "custom", message: `Duplicate page slug "${page.slug}"` });
      }
      slugs.add(page.slug);
    }
    if (!slugs.has("")) ctx.addIssue({ code: "custom", message: "Project has no home page" });
  });
