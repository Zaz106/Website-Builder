import type { ComponentType } from "react";
import type { SlotDef } from "../theme/slots";
import type { BlockTheme } from "../theme/types";
import type { FieldMap, InferContent } from "./fields";

/**
 * Everything a block component receives. Blocks are pure: they know nothing about the editor,
 * selection, persistence or export. The same component renders on the canvas, in preview and in
 * exported sites.
 */
export type BlockComponentProps<C = Record<string, string>> = {
  /** Section instance id; useful for anchors and aria ids */
  id: string;
  content: C;
  /** Theme with this section's overrides already applied */
  theme: BlockTheme;
  /**
   * States the editor is forcing for preview (e.g. `{ menu: "open" }`), keyed by the names in
   * the block's `states`. Undefined on live sites: the block manages its own state.
   */
  state?: Record<string, string>;
};

export type BlockStatus =
  /** Carried over from the original builder; scheduled to be replaced by higher-quality blocks */
  "legacy" | "stable";

/** A hidden or interactive state the editor can preview, such as an open mobile menu. */
export type BlockStateDef = {
  label: string;
  options: readonly { value: string; label: string }[];
};

/**
 * Behaviour the block author built in (a burger toggling the menu, a question opening its answer).
 * Users don't wire these; the Flow view lists them so the site's behaviour is visible.
 */
export type BlockBehaviour = {
  /** The slot that triggers it, e.g. "mobileMenuToggle" */
  trigger: string;
  event: "click" | "hover";
  /** What happens, in plain words: "Opens and closes the mobile menu" */
  effect: string;
  /** The state it changes, if the block declares one */
  state?: string;
};

export type BlockDesign = {
  /** Section-level controls the block supports. All default to true. */
  root?: { background?: boolean; spacing?: boolean; width?: boolean };
  /** The named pieces a user may style, and what kind of piece each one is */
  slots?: Record<string, SlotDef>;
};

export interface BlockDefinition<M extends FieldMap = FieldMap> {
  /** Section type, e.g. "hero". Variants of the same type are interchangeable in the inspector. */
  type: string;
  /** Globally unique id, e.g. "hero-a". Also the block's folder name: src/blocks/<type>/<variant>. */
  variant: string;
  /** Bump when `fields` change shape and provide `migrate` */
  version: number;
  label: string;
  category: string;
  description?: string;
  status: BlockStatus;
  fields: M;
  component: ComponentType<BlockComponentProps<InferContent<M>>>;
  /** Pinned blocks always sit at the start or end of a page (navigation, footers) */
  placement?: "start" | "end";
  maxPerPage?: number;
  /** Upgrades props saved with an older `version` of this block */
  migrate?: (props: Record<string, unknown>, fromVersion: number) => Record<string, unknown>;
  /** Slots and section-level design controls; blocks without it get colours and mode only */
  design?: BlockDesign;
  states?: Record<string, BlockStateDef>;
  behaviours?: readonly BlockBehaviour[];
  /**
   * "interactive" blocks hold state or handle events and ship JavaScript; "static" blocks
   * (the default) are exported as server-rendered HTML only.
   */
  runtime?: "static" | "interactive";
}

// Registries hold blocks with different field maps side by side.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyBlockDefinition = BlockDefinition<any>;
