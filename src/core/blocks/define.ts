import type { FieldDef, FieldMap, ImageValue, InferContent, LinkValue, ScalarField } from "./fields";
import { resolveHref, type LinkResolver } from "./links";
import {
  assetIdOf,
  hasDangerousScheme,
  isSafeHref,
  isSafeImageSrc,
  type AssetResolver,
} from "./media";
import type { AnyBlockDefinition, BlockDefinition } from "./types";
import { keyedItems, validateElements } from "./elements";

/**
 * Turn stored references into loadable URLs: `asset:<id>` images and `page:<id>` links. Without
 * a resolver a reference is kept as-is, which is what the inspector needs for editing.
 */
export type ContentResolvers = { asset?: AssetResolver; link?: LinkResolver };

export function defineBlock<M extends FieldMap>(
  definition: BlockDefinition<M>,
): BlockDefinition<M> {
  validateElements(definition);
  return definition;
}

function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

export function getDefaultContent<M extends FieldMap>(
  definition: BlockDefinition<M>,
): InferContent<M> {
  const content: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(definition.fields)) {
    content[key] = field.kind === "repeater" ? keyedItems(clone(field.default)) : clone(field.default);
  }
  return content as InferContent<M>;
}

function matchesKind(field: FieldDef, value: unknown): boolean {
  switch (field.kind) {
    case "text":
    case "textarea":
    case "richText":
    case "commaList":
    case "color":
    case "select":
      return typeof value === "string";
    case "boolean":
      return typeof value === "boolean";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "list":
      return Array.isArray(value) && value.every((v) => typeof v === "string");
    case "link":
    case "image":
      return typeof value === "object" && value !== null && !Array.isArray(value);
    case "repeater":
      return Array.isArray(value) && value.every((v) => typeof v === "object" && v !== null);
  }
}

const str = (value: unknown, fallback: string) => (typeof value === "string" ? value : fallback);

/**
 * Unsafe sources fall back to the field default. With a resolver, `asset:` references become
 * loadable URLs (or the default, if the asset is gone); without one they're kept for editing.
 */
function resolveImage(field: ScalarField & { kind: "image" }, value: object, resolve?: AssetResolver) {
  const merged = { ...field.default, ...value } as ImageValue;
  let src = str(merged.src, field.default.src);
  if (!isSafeImageSrc(src)) src = field.default.src;
  const id = assetIdOf(src);
  if (id && resolve) src = resolve(id) ?? field.default.src;
  return { ...merged, src, alt: str(merged.alt, field.default.alt) };
}

function resolveLink(field: ScalarField & { kind: "link" }, value: object, resolve?: LinkResolver) {
  const merged = { ...field.default, ...value } as LinkValue;
  const href = str(merged.href, field.default.href);
  return {
    ...merged,
    label: str(merged.label, field.default.label),
    href: isSafeHref(href) ? resolveHref(href, resolve) : "#",
  };
}

function resolveScalar(field: ScalarField, value: unknown, resolvers: ContentResolvers): unknown {
  if (value === undefined || !matchesKind(field, value)) return clone(field.default);
  if (field.kind === "image") return resolveImage(field, value as object, resolvers.asset);
  if (field.kind === "link") return resolveLink(field, value as object, resolvers.link);
  return value;
}

/**
 * Stored props merged over the block's defaults. Values of the wrong shape fall back to the
 * default so a malformed document can never crash a block, and image/link URLs are sanitised
 * so it can never render a script URL.
 */
export function resolveContent(
  definition: AnyBlockDefinition,
  props: Record<string, unknown> | undefined,
  resolvers: ContentResolvers = {},
): Record<string, unknown> {
  const content: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(definition.fields as FieldMap)) {
    const value = props?.[key];
    if (field.kind !== "repeater") {
      content[key] = resolveScalar(field, value, resolvers);
    } else if (value === undefined || !matchesKind(field, value)) {
      content[key] = keyedItems(clone(field.default));
    } else {
      content[key] = keyedItems(value as Record<string, unknown>[]).map((item) => {
        const next = { ...item };
        for (const [subKey, sub] of Object.entries(field.fields)) {
          next[subKey] = resolveScalar(sub, item[subKey], resolvers);
        }
        return next;
      });
    }
  }
  return content;
}

/** Image and link URLs that must never be stored, even half-typed. */
function hasUnsafeUrl(field: ScalarField, value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  if (field.kind === "image") {
    const src = (value as Partial<ImageValue>).src;
    return typeof src === "string" && hasDangerousScheme(src);
  }
  if (field.kind === "link") {
    const href = (value as Partial<LinkValue>).href;
    return typeof href === "string" && hasDangerousScheme(href);
  }
  return false;
}

function isStorable(field: FieldDef, value: unknown): boolean {
  if (!matchesKind(field, value)) return false;
  if (field.kind !== "repeater") return !hasUnsafeUrl(field, value);
  return (value as Record<string, unknown>[]).every((item) =>
    Object.entries(field.fields).every(([key, sub]) => !hasUnsafeUrl(sub, item[key])),
  );
}

/** Keeps only props that the definition declares, that have the right shape and no script URLs. */
export function sanitizeProps(
  definition: AnyBlockDefinition,
  props: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(definition.fields as FieldMap)) {
    if (key in props && isStorable(field, props[key])) {
      result[key] = field.kind === "repeater" ? keyedItems(props[key] as Record<string, unknown>[]) : props[key];
    }
  }
  return result;
}
