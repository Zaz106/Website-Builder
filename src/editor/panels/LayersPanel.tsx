"use client";

import { registry } from "@/blocks/registry";
import { Component, Eye, EyeOff, GripVertical, Lock, Plus } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useActivePage } from "../hooks";
import { useEditorStore } from "../store/editorStore";
import { dispatch } from "../store/projectStore";
import { Button } from "../ui/controls";
import { setGrabbing, swallowNextClick } from "../ui/drag";
import styles from "./panels.module.css";

/** Pointer travel before a press on a row becomes a drag */
const DRAG_THRESHOLD = 4;

export function LayersPanel() {
  const page = useActivePage();
  const selection = useEditorStore((s) => s.selection);
  const hovered = useEditorStore((s) => s.hoveredSectionId);
  const { select, hoverSection, openInsert } = useEditorStore.getState();
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const stopDrag = useRef<(() => void) | null>(null);
  const sectionsRef = useRef(page.sections);

  useEffect(() => {
    sectionsRef.current = page.sections;
  }, [page.sections]);

  useEffect(() => () => stopDrag.current?.(), []);

  // Pointer events rather than native drag and drop, which forces the OS "move" cursor.
  const startDrag = (e: ReactPointerEvent, sectionId: string) => {
    if (e.button !== 0 || stopDrag.current) return;
    if ((e.target as HTMLElement).closest("[data-no-drag]")) return;
    const start = { x: e.clientX, y: e.clientY };
    let dragging = false;
    let target: number | null = null;

    const slotAt = (y: number) => {
      const rows = listRef.current?.querySelectorAll<HTMLElement>("[data-layer-row]") ?? [];
      let slot = 0;
      rows.forEach((row) => {
        const r = row.getBoundingClientRect();
        if (y > r.top + r.height / 2) slot++;
      });
      return slot;
    };

    const onMove = (ev: PointerEvent) => {
      if (!dragging) {
        if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < DRAG_THRESHOLD) return;
        dragging = true;
        window.getSelection()?.removeAllRanges();
        setGrabbing(true);
        setDragId(sectionId);
      }
      target = slotAt(ev.clientY);
      setDropIndex(target);
    };

    const onUp = () => {
      if (dragging) {
        swallowNextClick();
        const from = sectionsRef.current.findIndex((s) => s.id === sectionId);
        if (from !== -1 && target !== null) {
          const to = target > from ? target - 1 : target;
          if (to !== from) dispatch({ type: "section.move", sectionId, toIndex: to });
        }
      }
      stop();
    };

    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || !dragging) return;
      ev.stopImmediatePropagation();
      stop();
    };

    const stop = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("keydown", onKey, true);
      if (dragging) setGrabbing(false);
      setDragId(null);
      setDropIndex(null);
      stopDrag.current = null;
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("keydown", onKey, true);
    stopDrag.current = stop;
  };

  return (
    <div ref={listRef} className={styles.list}>
      <div className={styles.listHeader}>
        <span>{page.name}</span>
        <Button size="small" variant="ghost" onClick={() => openInsert(null)}>
          <Plus size={13} /> Add
        </Button>
      </div>
      {page.sections.length === 0 && (
        <p className={styles.emptyNote}>No sections on this page yet.</p>
      )}
      {page.sections.map((section, index) => {
        const def = registry.get(section.variant);
        const pinned = !!def?.placement;
        const selected = selection?.kind === "section" && selection.id === section.id;
        return (
          <div
            key={section.id}
            className={styles.item}
            data-layer-row=""
            data-draggable={!pinned || undefined}
            data-dragging={dragId === section.id || undefined}
            data-selected={selected || undefined}
            data-hovered={(hovered === section.id && !selected) || undefined}
            data-hidden={section.hidden || undefined}
            data-drop={
              dropIndex === index
                ? "before"
                : dropIndex === index + 1 && index === page.sections.length - 1
                  ? "after"
                  : undefined
            }
            onPointerDown={pinned ? undefined : (e) => startDrag(e, section.id)}
            onPointerEnter={() => hoverSection(section.id)}
            onPointerLeave={() => hoverSection(null)}
          >
            <span
              className={styles.grip}
              aria-hidden="true"
              title={pinned ? "Pinned to the page" : "Drag to reorder"}
            >
              {pinned ? <Lock size={12} /> : <GripVertical size={14} />}
            </span>
            <button
              type="button"
              className={styles.itemMain}
              title={section.name ?? def?.label ?? section.variant}
              onClick={() => select({ kind: "section", id: section.id }, { reveal: true })}
            >
              <span className={styles.itemName}>
                {section.name ?? def?.label ?? section.variant}
              </span>
              <span className={styles.itemMeta}>
                {section.sharedId && <Component size={12} aria-label="Shared component" />}
                {section.sharedId ? "Shared" : (def?.category ?? "Missing")}
              </span>
            </button>
            <div
              className={styles.itemActions}
              data-visible={section.hidden || undefined}
              data-no-drag=""
            >
              <Button
                size="small"
                icon
                variant="ghost"
                title={section.hidden ? "Show" : "Hide"}
                aria-label={section.hidden ? "Show section" : "Hide section"}
                onClick={() =>
                  dispatch({
                    type: "section.update",
                    sectionId: section.id,
                    hidden: !section.hidden,
                  })
                }
              >
                {section.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
