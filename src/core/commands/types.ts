import type { Asset, PageSeo, SectionInstance } from "../project/types";
import type {
  ColorMode,
  ElementRole,
  FontPair,
  PaletteColors,
  SectionOverrides,
  SiteTheme,
} from "../theme/types";

export type ThemePatch = {
  /** Colours for one mode's palette; `mode` picks which (default: the site's current mode) */
  colors?: Partial<PaletteColors>;
  mode?: ColorMode;
  fonts?: Partial<FontPair>;
  showBadge?: boolean;
  /** Site styles per element role; `null` resets a prop to the blocks' own design */
  styles?: Partial<Record<ElementRole, Record<string, string | number | number[] | null>>>;
  /** Content width and section spacing in px; `null` resets */
  layout?: { width?: number | null; spacing?: number | null };
};

/**
 * Every change to a ProjectDocument is one of these. The editor UI, keyboard shortcuts and AI
 * all emit commands, so undo/redo, validation and (later) collaboration work the same everywhere.
 * Ids for new entities are optional; pass them when the caller wants to select the result.
 *
 * Content commands on a section that is a shared component instance (`sharedId`) edit the shared
 * source, so the change shows on every page that uses it.
 */
export type Command =
  | { type: "project.rename"; name: string }
  /** Starts the site over from the starter template, keeping the project's id and name. Not accepted from untrusted sources. */
  | { type: "project.reset" }
  | { type: "theme.update"; patch: ThemePatch }
  | { type: "theme.brand"; brand: NonNullable<SiteTheme["brand"]> }
  | { type: "theme.applyKit"; name: string }
  | { type: "theme.setMode"; mode: ColorMode }
  | { type: "page.add"; name: string; pageId?: string }
  | { type: "page.update"; pageId: string; name?: string; slug?: string; seo?: Partial<PageSeo> }
  | { type: "page.duplicate"; pageId: string; newPageId?: string }
  | { type: "page.remove"; pageId: string }
  | { type: "page.move"; pageId: string; toIndex: number }
  | { type: "section.add"; pageId: string; variant: string; index?: number; sectionId?: string }
  | { type: "section.paste"; pageId: string; section: SectionInstance }
  | { type: "section.remove"; sectionId: string }
  | { type: "section.duplicate"; sectionId: string; newSectionId?: string }
  | { type: "section.move"; sectionId: string; toIndex: number }
  | { type: "section.setVariant"; sectionId: string; variant: string }
  | { type: "section.updateProps"; sectionId: string; props: Record<string, unknown> }
  | { type: "section.setOverrides"; sectionId: string; overrides: SectionOverrides | null }
  | { type: "section.update"; sectionId: string; hidden?: boolean; name?: string }
  /** Turns a section into a shared component that other pages can use */
  | { type: "shared.create"; sectionId: string; name?: string; sharedId?: string }
  /** Adds an instance of a shared component to a page */
  | { type: "shared.insert"; pageId: string; sharedId: string; index?: number; sectionId?: string }
  /** Makes an instance an independent copy again; the source goes once nothing uses it */
  | { type: "shared.detach"; sectionId: string }
  | { type: "shared.rename"; sharedId: string; name: string }
  /** Stores an uploaded image; fields then reference it as `asset:<id>`. */
  | { type: "asset.add"; asset: Asset }
  | { type: "asset.remove"; assetId: string }
  | {
      type: "asset.update";
      assetId: string;
      alt?: string;
      focalPoint?: { x: number; y: number } | null;
    };

export type CommandType = Command["type"];
