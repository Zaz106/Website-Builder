"use client";

import { useEffect } from "react";
import { useEditorStore } from "../store/editorStore";
import { useProjectStore } from "../store/projectStore";
import { repository } from "./repository";
import { createSaveQueue } from "./saveQueue";

const SAVE_DELAY_MS = 400;

/** Persists the project shortly after every change and reports progress in the header. */
export function useAutosave() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { setSaveStatus } = useEditorStore.getState();
    let queue = createSaveQueue(repository.save.bind(repository), setSaveStatus);

    const unsubscribe = useProjectStore.subscribe((state, prev) => {
      if (!state.project || state.project === prev.project) return;
      if (!prev.project || prev.project.id !== state.project.id) {
        clearTimeout(timer);
        queue.dispose();
        void queue.flush();
        queue = createSaveQueue(repository.save.bind(repository), setSaveStatus);
        return;
      }
      queue.enqueue(state.project);
      clearTimeout(timer);
      timer = setTimeout(() => { void queue.flush(); }, SAVE_DELAY_MS);
    });

    const flush = () => {
      clearTimeout(timer);
      void queue.flush();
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
      queue.dispose();
      void queue.flush();
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
}
