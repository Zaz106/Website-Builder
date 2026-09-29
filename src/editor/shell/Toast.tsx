"use client";

import { useEffect } from "react";
import { useEditorStore } from "../store/editorStore";
import { useProjectStore } from "../store/projectStore";
import { useLatest, usePresence } from "../ui/usePresence";
import styles from "./shell.module.css";

export function Toast() {
  const current = useEditorStore((s) => s.toast);
  const toast = useLatest(current);
  const presence = usePresence(current !== null, 160);
  const lastError = useProjectStore((s) => s.lastError);

  useEffect(() => {
    if (!lastError) return;
    useEditorStore.getState().showToast(lastError, "error");
    useProjectStore.getState().clearError();
  }, [lastError]);

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => useEditorStore.getState().dismissToast(), 3500);
    return () => clearTimeout(timer);
  }, [current]);

  if (!presence.mounted || !toast) return null;
  return (
    <div
      key={toast.id}
      className={styles.toast}
      data-tone={toast.tone}
      data-closing={presence.closing || undefined}
      role="status"
    >
      {toast.message}
    </div>
  );
}
