"use client";

import { useEffect } from "react";
import { useEditorStore } from "../store/editorStore";
import { useProjectStore } from "../store/projectStore";
import { repository } from "./repository";

const SAVE_DELAY_MS = 400;

/** Persists the project shortly after every change and reports progress in the header. */
export function useAutosave() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { setSaveStatus } = useEditorStore.getState();

    const unsubscribe = useProjectStore.subscribe((state, prev) => {
      if (!state.project || state.project === prev.project) return;
      if (!prev.project || prev.project.id !== state.project.id) return;
      setSaveStatus("unsaved");
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const project = useProjectStore.getState().project;
        if (!project) return;
        setSaveStatus("saving");
        try {
          await repository.save(project);
          setSaveStatus("saved");
        } catch {
          setSaveStatus("error");
        }
      }, SAVE_DELAY_MS);
    });

    const flush = () => {
      const project = useProjectStore.getState().project;
      if (project && useEditorStore.getState().saveStatus === "unsaved") {
        void repository.save(project);
      }
    };
    // IndexedDB writes are async, so also save when the tab is hidden: unload may cut them off.
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", onHide);

    return () => {
      unsubscribe();
      clearTimeout(timer);
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
}
