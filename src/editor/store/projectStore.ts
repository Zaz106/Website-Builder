import { registry } from "@/blocks/registry";
import { applyCommand, CommandError, type Command } from "@/core/commands";
import type { ProjectDocument } from "@/core/project";
import { applyPatches, enablePatches, produceWithPatches, type Patch } from "immer";
import { create } from "zustand";
import { useEditorStore } from "./editorStore";

enablePatches();

const HISTORY_LIMIT = 200;
const COALESCE_MS = 1000;

type HistoryEntry = {
  patches: Patch[];
  inverse: Patch[];
  coalesceKey?: string;
  at: number;
};

export type DispatchOptions = {
  /** Consecutive commands with the same key within a second become one undo step (typing). */
  coalesceKey?: string;
};

type ProjectState = {
  project: ProjectDocument | null;
  past: HistoryEntry[];
  future: HistoryEntry[];
  lastError: string | null;
  load: (project: ProjectDocument) => void;
  /** Applies one or more commands as a single undo step. Returns false if any was rejected. */
  dispatch: (command: Command | Command[], options?: DispatchOptions) => boolean;
  undo: () => void;
  redo: () => void;
  clearError: () => void;
};

export const useProjectStore = create<ProjectState>()((set, get) => ({
  project: null,
  past: [],
  future: [],
  lastError: null,

  load: (project) => set({ project, past: [], future: [], lastError: null }),

  dispatch: (command, options = {}) => {
    if (useEditorStore.getState().workspaceBusy) return false;
    const { project, past } = get();
    if (!project) return false;
    const commands = Array.isArray(command) ? command : [command];

    let next: ProjectDocument;
    let patches: Patch[];
    let inverse: Patch[];
    try {
      [next, patches, inverse] = produceWithPatches(project, (draft) => {
        for (const cmd of commands) applyCommand(draft, cmd, { registry });
      });
    } catch (error) {
      if (error instanceof CommandError) {
        set({ lastError: error.message });
        return false;
      }
      throw error;
    }
    if (patches.length === 0) return true;

    const now = Date.now();
    const last = past[past.length - 1];
    let nextPast: HistoryEntry[];
    if (
      options.coalesceKey &&
      last?.coalesceKey === options.coalesceKey &&
      now - last.at < COALESCE_MS
    ) {
      nextPast = [
        ...past.slice(0, -1),
        {
          patches: [...last.patches, ...patches],
          inverse: [...inverse, ...last.inverse],
          coalesceKey: options.coalesceKey,
          at: now,
        },
      ];
    } else {
      nextPast = [...past, { patches, inverse, coalesceKey: options.coalesceKey, at: now }].slice(
        -HISTORY_LIMIT,
      );
    }
    set({ project: next, past: nextPast, future: [], lastError: null });
    return true;
  },

  undo: () => {
    if (useEditorStore.getState().workspaceBusy) return;
    const { project, past, future } = get();
    const entry = past[past.length - 1];
    if (!project || !entry) return;
    set({
      project: applyPatches(project, entry.inverse),
      past: past.slice(0, -1),
      future: [{ ...entry, coalesceKey: undefined }, ...future],
    });
  },

  redo: () => {
    if (useEditorStore.getState().workspaceBusy) return;
    const { project, past, future } = get();
    const entry = future[0];
    if (!project || !entry) return;
    set({
      project: applyPatches(project, entry.patches),
      past: [...past, entry],
      future: future.slice(1),
    });
  },

  clearError: () => set({ lastError: null }),
}));

/** The loaded project. Only call inside the editor, after the project has loaded. */
export function useProject(): ProjectDocument {
  const project = useProjectStore((s) => s.project);
  if (!project) throw new Error("useProject called before a project was loaded");
  return project;
}

export const dispatch = (command: Command | Command[], options?: DispatchOptions) =>
  useProjectStore.getState().dispatch(command, options);
