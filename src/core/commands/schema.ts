import { z } from "zod";
import {
  assetSchema,
  colorModeSchema,
  paletteSchema,
  sectionOverridesSchema,
  sectionSchema,
  brandSchema,
} from "../project/schema";
import type { Command } from "./types";

const styleValue = z.union([z.string(), z.number(), z.array(z.number()), z.null()]);
const nullableNumber = z.number().nullable().optional();

const id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, "Invalid identifier");
const index = z.number().int().optional();

/**
 * Runtime validation for commands arriving from outside the editor (AI responses, imports,
 * future collaboration). The AI never writes code; it proposes commands that pass this schema.
 */
export const commandSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("project.rename"), name: z.string() }),
  z.object({ type: z.literal("theme.brand"), brand: brandSchema }),
  z.object({
    type: z.literal("theme.update"),
    patch: z.object({
      colors: paletteSchema.partial().optional(),
      mode: colorModeSchema.optional(),
      fonts: z.object({ heading: z.string(), body: z.string() }).partial().optional(),
      showBadge: z.boolean().optional(),
      styles: z
        .partialRecord(
          z.enum(["heading", "subheading", "body", "pill", "link", "button", "card", "image"]),
          z.record(z.string(), styleValue),
        )
        .optional(),
      layout: z.object({ width: nullableNumber, spacing: nullableNumber }).optional(),
    }),
  }),
  z.object({ type: z.literal("theme.applyKit"), name: z.string() }),
  z.object({ type: z.literal("theme.setMode"), mode: colorModeSchema }),
  z.object({ type: z.literal("page.add"), name: z.string(), pageId: id.optional() }),
  z.object({
    type: z.literal("page.update"),
    pageId: id,
    name: z.string().optional(),
    slug: z.string().optional(),
    seo: z.object({ title: z.string(), description: z.string() }).partial().optional(),
  }),
  z.object({ type: z.literal("page.duplicate"), pageId: id, newPageId: id.optional() }),
  z.object({ type: z.literal("page.remove"), pageId: id }),
  z.object({ type: z.literal("page.move"), pageId: id, toIndex: z.number().int() }),
  z.object({
    type: z.literal("section.add"),
    pageId: id,
    variant: z.string(),
    index,
    sectionId: id.optional(),
  }),
  z.object({ type: z.literal("section.remove"), sectionId: id }),
  z.object({ type: z.literal("section.paste"), pageId: id, section: sectionSchema }),
  z.object({ type: z.literal("section.duplicate"), sectionId: id, newSectionId: id.optional() }),
  z.object({ type: z.literal("section.move"), sectionId: id, toIndex: z.number().int() }),
  z.object({ type: z.literal("section.setVariant"), sectionId: id, variant: z.string() }),
  z.object({
    type: z.literal("section.updateProps"),
    sectionId: id,
    props: z.record(z.string(), z.unknown()),
  }),
  z.object({
    type: z.literal("section.setOverrides"),
    sectionId: id,
    overrides: sectionOverridesSchema.nullable(),
  }),
  z.object({
    type: z.literal("section.update"),
    sectionId: id,
    hidden: z.boolean().optional(),
    name: z.string().optional(),
  }),
  z.object({
    type: z.literal("shared.create"),
    sectionId: id,
    name: z.string().optional(),
    sharedId: id.optional(),
  }),
  z.object({
    type: z.literal("shared.insert"),
    pageId: id,
    sharedId: id,
    index,
    sectionId: id.optional(),
  }),
  z.object({ type: z.literal("shared.detach"), sectionId: id }),
  z.object({ type: z.literal("shared.rename"), sharedId: id, name: z.string() }),
  z.object({ type: z.literal("asset.add"), asset: assetSchema }),
  z.object({ type: z.literal("asset.remove"), assetId: id }),
  z.object({
    type: z.literal("asset.update"),
    assetId: id,
    alt: z.string().optional(),
    focalPoint: z.object({ x: z.number(), y: z.number() }).nullable().optional(),
  }),
]) satisfies z.ZodType<Command>;

/** Reset is an editor-only command, never accepted from AI/external input. */
export const internalCommandSchema = z.union([
  commandSchema,
  z.object({ type: z.literal("project.reset") }).strict(),
]);
