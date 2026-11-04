import { create } from "zustand";

export type Viewport = "mobile" | "tablet" | "laptop" | "desktop";

export const VIEWPORTS: Record<Viewport, { label: string; width: number; height: number }> = {
  mobile: { label: "Mobile", width: 390, height: 844 },
  tablet: { label: "Tablet", width: 768, height: 1024 },
  laptop: { label: "Laptop", width: 1280, height: 800 },
  desktop: { label: "Desktop", width: 1920, height: 1080 },
};

export const ZOOM_PRESETS = [0.25, 0.5, 0.75, 1, 1.5, 2] as const;

/** A section, optionally narrowed to one of its named slots (a button, the heading, a card). */
export type Selection =
  | { kind: "section"; id: string; slot?: string; itemKey?: string }
  | { kind: "page"; id: string }
  | null;

export type LeftTab = "pages" | "layers" | "styles" | "add" | "media";

/** The main area: the page canvas, or the site's flow (pages and how they connect). */
export type MainView = "brief" | "canvas" | "flow" | "styles" | "settings";

/** Design comes first: it's iterated on, while content is usually written once. */
export type InspectorTab = "design" | "content";

export type SaveStatus = "saved" | "saving" | "unsaved" | "error";

/** Screen-space position of the page (top-left corner, in canvas pixels) and its scale. */
export type Camera = { x: number; y: number; zoom: number };

/**
 * The block flyout next to the left panel: browse a category to insert a block, or swap the
 * selected section for another variant of the same type.
 */
export type BlockPicker =
  { mode: "insert"; category: string | null; query: string } | { mode: "replace" } | null;

export const ZOOM_MIN = 0.1;
export const ZOOM_MAX = 4;

type EditorState = {
  workspaceBusy: boolean;
  clipboardAvailable: boolean;
  leftCollapsed: boolean;
  activePageId: string | null;
  selection: Selection;
  hoveredSectionId: string | null;
  /** A section being dragged on the canvas; selection chrome hides while it moves */
  draggingSectionId: string | null;
  leftTab: LeftTab;
  inspectorTab: InspectorTab;
  blockPicker: BlockPicker;
  viewport: Viewport;
  camera: Camera;
  /** The flow view's own pan and zoom */
  flowCamera: Camera;
  view: MainView;
  /** Clicks reach the blocks (menus, accordions) instead of selecting sections */
  interact: boolean;
  /** States forced for preview on the canvas, per section id (e.g. `{ menu: "open" }`) */
  previewStates: Record<string, Record<string, string>>;
  /** Incremented to ask the canvas to fit the page to the screen */
  fitRequest: number;
  /** A section the canvas should scroll into view once it has been laid out */
  revealSectionId: string | null;
  revealPageId: string | null;
  saveStatus: SaveStatus;
  /** When the last save finished; drives the header's transient "Saved" confirmation */
  lastSavedAt: number | null;
  aiBusy: boolean;
  aiDialogOpen: boolean;
  workspaceDialog: "account" | "upgrade" | "manage" | "help" | "share" | "notes" | null;
  toast: { id: number; message: string; tone: "info" | "error" } | null;

  setActivePage: (id: string) => void;
  select: (selection: Selection, options?: { reveal?: boolean }) => void;
  hoverSection: (id: string | null) => void;
  setDraggingSection: (id: string | null) => void;
  setLeftTab: (tab: LeftTab) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  openInsert: (category: string | null, query?: string) => void;
  openReplace: () => void;
  closePicker: () => void;
  setViewport: (viewport: Viewport) => void;
  setCamera: (camera: Camera) => void;
  setFlowCamera: (camera: Camera) => void;
  setView: (view: MainView) => void;
  setInteract: (interact: boolean) => void;
  /** `value` undefined clears the forced state so the block manages it again */
  setPreviewState: (sectionId: string, state: string, value: string | undefined) => void;
  requestFit: () => void;
  clearReveal: () => void;
  setSaveStatus: (status: SaveStatus) => void;
  setAiBusy: (busy: boolean) => void;
  setAiDialogOpen: (open: boolean) => void;
  setWorkspaceDialog: (dialog: EditorState["workspaceDialog"]) => void;
  showToast: (message: string, tone?: "info" | "error") => void;
  dismissToast: () => void;
};

export const clampZoom = (zoom: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));

export const useEditorStore = create<EditorState>()((set) => ({
  workspaceBusy: false,
  clipboardAvailable: false,
  leftCollapsed: false,
  activePageId: null,
  selection: null,
  hoveredSectionId: null,
  draggingSectionId: null,
  leftTab: "layers",
  inspectorTab: "design",
  blockPicker: null,
  viewport: "desktop",
  camera: { x: 0, y: 0, zoom: 1 },
  flowCamera: { x: 0, y: 0, zoom: 1 },
  view: "canvas",
  interact: false,
  previewStates: {},
  fitRequest: 0,
  revealSectionId: null,
  revealPageId: null,
  saveStatus: "saved",
  lastSavedAt: null,
  aiBusy: false,
  aiDialogOpen: false,
  workspaceDialog: null,
  toast: null,

  setActivePage: (id) =>
    set((s) =>
      s.activePageId === id
        ? { selection: null, hoveredSectionId: null, revealPageId: id }
        : {
            activePageId: id,
            selection: null,
            hoveredSectionId: null,
            blockPicker: s.blockPicker?.mode === "replace" ? null : s.blockPicker,
            revealSectionId: null,
            revealPageId: id,
          },
    ),
  select: (selection, options) =>
    set((s) => ({
      selection,
      revealSectionId:
        options?.reveal && selection?.kind === "section" ? selection.id : s.revealSectionId,
      blockPicker:
        s.blockPicker?.mode === "replace" && selection?.kind !== "section" ? null : s.blockPicker,
    })),
  hoverSection: (id) => set({ hoveredSectionId: id }),
  setDraggingSection: (draggingSectionId) =>
    set(draggingSectionId ? { draggingSectionId, hoveredSectionId: null } : { draggingSectionId }),
  setLeftTab: (leftTab) =>
    set((s) => ({ leftTab, blockPicker: s.blockPicker?.mode === "insert" ? null : s.blockPicker })),
  setInspectorTab: (inspectorTab) => set({ inspectorTab }),
  openInsert: (category, query = "") =>
    set({ leftTab: "add", blockPicker: { mode: "insert", category, query } }),
  openReplace: () => set({ blockPicker: { mode: "replace" } }),
  closePicker: () => set({ blockPicker: null }),
  setViewport: (viewport) => set((s) => ({ viewport, fitRequest: s.fitRequest + 1 })),
  setCamera: (camera) => set({ camera }),
  setFlowCamera: (flowCamera) => set({ flowCamera }),
  setView: (view) => set((s) => ({ view, blockPicker: view !== "canvas" ? null : s.blockPicker })),
  setInteract: (interact) => set({ interact, hoveredSectionId: null }),
  setPreviewState: (sectionId, state, value) =>
    set((s) => {
      const current = { ...s.previewStates[sectionId] };
      if (value === undefined) delete current[state];
      else current[state] = value;
      const previewStates = { ...s.previewStates };
      if (Object.keys(current).length) previewStates[sectionId] = current;
      else delete previewStates[sectionId];
      return { previewStates };
    }),
  requestFit: () => set((s) => ({ fitRequest: s.fitRequest + 1 })),
  clearReveal: () => set({ revealSectionId: null }),
  setSaveStatus: (saveStatus) =>
    set(saveStatus === "saved" ? { saveStatus, lastSavedAt: Date.now() } : { saveStatus }),
  setAiBusy: (aiBusy) => set({ aiBusy }),
  setAiDialogOpen: (aiDialogOpen) => set({ aiDialogOpen }),
  setWorkspaceDialog: (workspaceDialog) => set({ workspaceDialog }),
  showToast: (message, tone = "info") => set({ toast: { id: Date.now(), message, tone } }),
  dismissToast: () => set({ toast: null }),
}));
