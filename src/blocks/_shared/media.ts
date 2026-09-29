import type { ImageValue } from "@/core/blocks";

/**
 * A CSS `url()` for an image field's src. The src is already sanitised by resolveContent; quoting
 * and escaping keeps it from ending the url() early and injecting other declarations.
 */
export function cssUrl(src: string): string {
  return `url("${src.replace(/["\\]/g, (c) => encodeURIComponent(c))}")`;
}

/** Content of the split CTA blocks: text fields plus an optional image. */
export type SplitCtaContent = Partial<
  Record<
    | "eyebrow"
    | "heading"
    | "feature1Title"
    | "feature1Desc"
    | "feature2Title"
    | "feature2Desc"
    | "primaryBtn"
    | "secondaryBtn",
    string
  >
> & { image?: ImageValue };

/** Upgrades the legacy free-text `imageUrl` prop to an image field. */
export function migrateImageUrl(props: Record<string, unknown>): Record<string, unknown> {
  const { imageUrl, ...rest } = props;
  if (rest.image !== undefined) return rest;
  const image: ImageValue = { src: typeof imageUrl === "string" ? imageUrl.trim() : "", alt: "" };
  return { ...rest, image };
}
