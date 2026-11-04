"use client";

import { registry } from "@/blocks/registry";
import { createId, findSection, resolveShared, type PageDocument } from "@/core/project";
import { useEffect } from "react";
import { activeCamera } from "./canvas/camera";
import { useEditorStore } from "./store/editorStore";
import { dispatch, useProject, useProjectStore } from "./store/projectStore";
import { copySelection, pasteSelection } from "./persistence/clipboard";
import { flushAutosave } from "./persistence/useAutosave";

/** The page shown on the canvas; falls back to the first page if the active one disappeared (undo). */
export function useActivePage(): PageDocument {
  const project = useProject();
  const activePageId = useEditorStore((s) => s.activePageId);
  return project.pages.find((p) => p.id === activePageId) ?? project.pages[0];
}

/**
 * The selected section. `section` is the page's instance (id, name, visibility); `content` is
 * what it renders, which for a shared component instance is the shared source.
 */
export function useSelectedSection() {
  const project = useProject();
  const selection = useEditorStore((s) => s.selection);
  if (selection?.kind !== "section") return null;
  const found = findSection(project, selection.id);
  if (!found) return null;
  const content = resolveShared(found.section, project.shared);
  return {
    ...found,
    content,
    slot: selection.slot,
    shared: found.section.sharedId ? project.shared[found.section.sharedId] : undefined,
    definition: registry.get(content.variant),
  };
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

/** Global editor shortcuts. Text inputs keep their native undo/redo and delete behaviour. */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const editor = useEditorStore.getState();
      const { undo, redo, project } = useProjectStore.getState();
      if ((e.target as HTMLElement)?.closest?.("dialog")) return;
      if (editor.workspaceBusy || editor.workspaceDialog || editor.aiDialogOpen) return;

      if (mod && e.key.toLowerCase() === "z" && !isTyping(e.target)) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "y" && !isTyping(e.target)) {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void flushAutosave().catch((error) => editor.showToast(error.message, "error"));
        return;
      }
      if (!["canvas", "flow"].includes(editor.view)) return;
      if (mod && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        activeCamera().zoomIn();
        return;
      }
      if (mod && e.key === "-") {
        e.preventDefault();
        activeCamera().zoomOut();
        return;
      }
      if (mod && e.key === "0") {
        e.preventDefault();
        editor.requestFit();
        return;
      }
      const selection = editor.selection;
      if (e.key === "Escape") {
        if (editor.blockPicker) editor.closePicker();
        else if (selection?.kind === "section" && selection.slot)
          editor.select({ kind: "section", id: selection.id });
        else editor.select(null);
        return;
      }
      if (isTyping(e.target)) return;
      if (mod && e.key.toLowerCase() === "c") {
        e.preventDefault();
        copySelection();
        return;
      }
      if (mod && e.key.toLowerCase() === "v") {
        e.preventDefault();
        pasteSelection();
        return;
      }
      if (selection?.kind !== "section" || !project) return;
      // Section shortcuts must never delete or duplicate the parent while editing an element.
      if (selection.slot) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        if (dispatch({ type: "section.remove", sectionId: selection.id })) editor.select(null);
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        const duplicate = createId("sec");
        if (
          dispatch({ type: "section.duplicate", sectionId: selection.id, newSectionId: duplicate })
        )
          editor.select({ kind: "section", id: duplicate }, { reveal: true });
      } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        const found = findSection(project, selection.id);
        if (!found) return;
        dispatch({
          type: "section.move",
          sectionId: selection.id,
          toIndex: found.index + (e.key === "ArrowUp" ? -1 : 1),
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
