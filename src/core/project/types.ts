import type { SectionOverrides, SiteTheme } from "../theme/types";

export const CURRENT_SCHEMA_VERSION = 6;

/**
 * Reserved for actions that aren't links: opening an overlay, submitting a form. Navigation and
 * scrolling are link targets on link fields (see `core/blocks/links.ts`), not bindings.
 */
export type InteractionBinding = {
  /** Field key inside the block that triggers the interaction (e.g. "primaryBtn") */
  source: string;
  event: "click" | "submit";
  action:
    | { kind: "navigate"; pageId: string }
    | { kind: "scrollTo"; sectionId: string }
    | { kind: "flow"; flowId: string };
};

export type SectionInstance = {
  id: string;
  type: string;
  variant: string;
  /** Version of the block definition these props were written for */
  version: number;
  props: Record<string, unknown>;
  overrides?: SectionOverrides;
  hidden?: boolean;
  /** Custom layer name; falls back to the block label */
  name?: string;
  interactions?: InteractionBinding[];
  /**
   * The section is an instance of a shared component (`project.shared[sharedId]`). Its content,
   * variant and overrides live on the shared source; `type`/`variant`/`version` here mirror it so
   * placement rules work per page, and `props` stays empty.
   */
  sharedId?: string;
};

/** A section used on several pages (a header, footer or shared CTA). Edit once, change everywhere. */
export type SharedSection = {
  id: string;
  name: string;
  type: string;
  variant: string;
  version: number;
  props: Record<string, unknown>;
  overrides?: SectionOverrides;
};

export type PageSeo = {
  title: string;
  description: string;
};

export type PageDocument = {
  id: string;
  name: string;
  /** "" for the home page, otherwise a URL-safe segment such as "about" */
  slug: string;
  seo: PageSeo;
  sections: SectionInstance[];
};

export type ImageAsset = {
  id: string;
  type: "image";
  filename: string;
  mimeType: string;
  width: number;
  height: number;
  alt: string;
  src: string;
  focalPoint?: { x: number; y: number };
};

export type FileAsset = {
  id: string;
  type: "file";
  filename: string;
  mimeType: "application/octet-stream";
  src: string;
  bytes: number;
};
export type VideoAsset = {
  id: string;
  type: "video";
  filename: string;
  provider: "youtube";
  videoId: string;
  src: string;
};
export type Asset = ImageAsset | FileAsset | VideoAsset;

/** The website itself: framework-neutral, serialisable and versioned. */
export type ProjectDocument = {
  schemaVersion: typeof CURRENT_SCHEMA_VERSION;
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  theme: SiteTheme;
  pages: PageDocument[];
  /** Uploaded images, referenced from content as `asset:<id>`. Unused ones are dropped on load. */
  assets: Record<string, Asset>;
  /** Shared components; a source is removed once no page uses it */
  shared: Record<string, SharedSection>;
};
