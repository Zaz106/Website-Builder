"use client";

import { useEffect } from "react";
import { useEditorStore } from "../store/editorStore";
import { useProjectStore } from "../store/projectStore";
import { repository } from "./repository";
import { createSaveQueue } from "./saveQueue";

const SAVE_DELAY_MS = 400;
let flushCurrent: (() => Promise<void>) | undefined;

export async function flushAutosave() {
  if (flushCurrent) await flushCurrent();
  else {
    const project = useProjectStore.getState().project;
    if (project) await repository.save(project);
  }
  if (useEditorStore.getState().saveStatus === "error")
    throw new Error("Project could not be saved. Retry before switching projects.");
}

/** Persists the project shortly after every change and reports progress in the header. */
export function useAutosave() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { setSaveStatus } = useEditorStore.getState();
    let queue = createSaveQueue(repository.save.bind(repository), setSaveStatus);
    flushCurrent = async () => {
      clearTimeout(timer);
      await queue.flush();
    };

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
      timer = setTimeout(() => {
        void queue.flush();
      }, SAVE_DELAY_MS);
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
      flushCurrent = undefined;
      clearTimeout(timer);
      queue.dispose();
      void queue.flush();
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
}
