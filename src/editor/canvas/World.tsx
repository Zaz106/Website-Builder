"use client";

import type { ReactNode } from "react";
import { useEditorStore } from "../store/editorStore";
import styles from "./canvas.module.css";

/**
 * Applies a camera's transform. It's the only part of a canvas that re-renders while panning or
 * zooming; `children` is created by the parent, so React skips the content subtree.
 */
export function World({
  source,
  children,
}: {
  source: "camera" | "flowCamera";
  children: ReactNode;
}) {
  const { x, y, zoom } = useEditorStore((s) => s[source]);
  return (
    <div
      className={styles.world}
      style={{ transform: `translate(${x}px, ${y}px) scale(${zoom})` }}
    >
      {children}
    </div>
  );
}
