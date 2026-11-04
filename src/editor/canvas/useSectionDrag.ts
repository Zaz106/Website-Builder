"use client";

import { registry } from "@/blocks/registry";
import type { PageDocument } from "@/core/project";
import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useEditorStore } from "../store/editorStore";
import { dispatch, useProjectStore } from "../store/projectStore";
import { setGrabbing, swallowNextClick } from "../ui/drag";
import { camera } from "./camera";
import styles from "./canvas.module.css";

/** How long to hold still on a section before it lifts */
const HOLD_MS = 300;
/** The hold ring only appears after this, so ordinary clicks never flash it */
const RING_DELAY_MS = 90;
const RING_RADIUS = 9;
/** Moving further than this during the hold cancels it (it was a click or a text selection) */
const HOLD_TOLERANCE = 5;
const SHIFT_MS = 200;
const DROP_MS = 180;
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const LIFT_SHADOW = "0 24px 60px rgba(0, 0, 0, 0.28), 0 0 0 2px #0099ff";
/** Distance from the canvas edge where dragging auto-scrolls, and the top speed (px/frame) */
const EDGE_ZONE = 56;
const MAX_PAN = 14;

type Item = { id: string; node: HTMLElement; top: number; height: number; pinned: boolean };

/**
 * Where `section.move` should put the dragged section: `slot` is its position among the other
 * movable sections (`others`, in page order). The command takes an index into the section list
 * without the dragged section and clamps it to the flow range itself.
 */
export function dropIndex(sectionIds: string[], draggedId: string, others: string[], slot: number) {
  const without = sectionIds.filter((id) => id !== draggedId);
  if (others.length === 0) return sectionIds.indexOf(draggedId);
  return slot < others.length
    ? without.indexOf(others[slot])
    : without.indexOf(others[others.length - 1]) + 1;
}

function measure(frame: HTMLElement, page: PageDocument): Item[] {
  const origin = frame.getBoundingClientRect();
  const scale = origin.width / frame.offsetWidth || 1;
  return [
    ...frame.querySelectorAll<HTMLElement>(":scope > [data-site-root] > [data-section-id]"),
  ].map((node) => {
    const r = node.getBoundingClientRect();
    const section = page.sections.find((s) => s.id === node.dataset.sectionId);
    return {
      id: node.dataset.sectionId!,
      node,
      top: (r.top - origin.top) / scale,
      height: r.height / scale,
      pinned: !!(section && registry.get(section.variant)?.placement),
    };
  });
}

/** A ring at the pointer that fills while you hold, so it's clear the section is being picked up. */
function createHoldRing(container: HTMLElement, clientX: number, clientY: number) {
  const box = container.getBoundingClientRect();
  const ring = document.createElement("div");
  ring.className = styles.holdRing;
  ring.style.left = `${clientX - box.left}px`;
  ring.style.top = `${clientY - box.top}px`;
  ring.style.setProperty("--ring-length", `${2 * Math.PI * RING_RADIUS}`);
  ring.style.setProperty("--ring-delay", `${RING_DELAY_MS}ms`);
  ring.style.setProperty("--ring-fill", `${HOLD_MS - RING_DELAY_MS}ms`);
  ring.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="${RING_RADIUS}" /><circle cx="12" cy="12" r="${RING_RADIUS}" /></svg>`;
  container.appendChild(ring);
  return {
    /** Pops the ring away once the section has lifted. */
    done() {
      ring.dataset.done = "";
      setTimeout(() => ring.remove(), 200);
    },
    remove: () => ring.remove(),
  };
}

function resetStyles(node: HTMLElement) {
  const { style } = node;
  style.transform = "";
  style.transition = "";
  style.position = "";
  style.zIndex = "";
  style.boxShadow = "";
  style.willChange = "";
}

/**
 * Press and hold a section on the canvas to pick it up, then drag to reorder. The other sections
 * slide out of the way as you go; pinned ones (nav, footer) never move and can't be picked up.
 * `onSettled` runs once a dropped or cancelled section has finished animating into place, so
 * anything measuring the page can re-read it. Returns the pointer-down handler for the page.
 */
export function useSectionDrag(
  frameRef: RefObject<HTMLDivElement | null>,
  containerRef: RefObject<HTMLDivElement | null>,
  page: PageDocument,
  onSettled: () => void,
) {
  const pageRef = useRef(page);
  const onSettledRef = useRef(onSettled);
  /** Set from press until the dropped section has settled; blocks overlapping gestures. */
  const active = useRef<(() => void) | null>(null);

  useEffect(() => {
    pageRef.current = page;
    onSettledRef.current = onSettled;
  }, [page, onSettled]);

  useEffect(() => () => active.current?.(), []);

  // A native drag of an image or link inside the page would steal the pointer mid-gesture.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const prevent = (e: DragEvent) => e.preventDefault();
    frame.addEventListener("dragstart", prevent);
    return () => frame.removeEventListener("dragstart", prevent);
  }, [frameRef]);

  return (e: ReactPointerEvent) => {
    const container = containerRef.current;
    const target = e.target as HTMLElement;
    const frame = target.closest<HTMLElement>("[data-canvas-page]");
    const activePage = useProjectStore
      .getState()
      .project?.pages.find((p) => p.id === frame?.dataset.canvasPage);
    if (!activePage || !frameRef.current?.contains(frame)) return;
    pageRef.current = activePage;
    useEditorStore.setState({ activePageId: activePage.id });
    if (e.button !== 0 || active.current || !frame || !container) return;
    if (target.closest("[data-editor-overlay], input, textarea, select")) return;
    const pressed = target.closest<HTMLElement>("[data-section-id]");
    if (!pressed || !frame.contains(pressed)) return;
    const sectionId = pressed.dataset.sectionId!;
    const pointerId = e.pointerId;

    const section = pageRef.current.sections.find((s) => s.id === sectionId);
    const pinned = !!(section && registry.get(section.variant)?.placement);
    const ring = pinned ? null : createHoldRing(container, e.clientX, e.clientY);

    const start = { x: e.clientX, y: e.clientY };
    let pointer = { ...start };
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let drag: {
      dragged: Item;
      others: Item[];
      all: Item[];
      startY: number;
      delta: number;
      slot: number;
      raf: number;
    } | null = null;

    const pageY = (clientY: number) => {
      const { y, zoom } = useEditorStore.getState().camera;
      return (clientY - container.getBoundingClientRect().top - y) / zoom;
    };

    const lift = () => {
      const current = pageRef.current;
      const all = measure(frame, current);
      const dragged = all.find((i) => i.id === sectionId);
      if (!dragged) return finish();
      const editor = useEditorStore.getState();
      if (dragged.pinned) {
        const def = section && registry.get(section.variant);
        editor.showToast(
          `${section?.name ?? def?.label ?? "This block"} is pinned to the ${def?.placement === "end" ? "bottom" : "top"} of the page`,
        );
        return finish();
      }
      const others = all.filter((i) => i !== dragged && !i.pinned);
      if (others.length === 0) return finish();

      ring?.done();
      window.getSelection()?.removeAllRanges();
      editor.select({ kind: "section", id: sectionId });
      editor.setDraggingSection(sectionId);
      container.dataset.dragging = "";
      setGrabbing(true);
      // The cursor follows the capturing element; without this Chrome keeps the arrow it had
      // when the press started a text selection.
      try {
        container.setPointerCapture(pointerId);
      } catch {
        // The pointer was already released.
      }

      Object.assign(dragged.node.style, {
        position: "relative",
        zIndex: "20",
        willChange: "transform",
        transition: `box-shadow ${SHIFT_MS}ms ${EASE}`,
        boxShadow: LIFT_SHADOW,
      });
      for (const o of others) o.node.style.transition = `transform ${SHIFT_MS}ms ${EASE}`;

      drag = {
        dragged,
        others,
        all,
        startY: pageY(start.y),
        delta: 0,
        slot: others.filter((o) => o.top < dragged.top).length,
        raf: requestAnimationFrame(autoPan),
      };
    };

    const update = () => {
      if (!drag) return;
      const { dragged, others } = drag;
      drag.delta = pageY(pointer.y) - drag.startY;
      dragged.node.style.transform = `translateY(${drag.delta}px)`;

      const centre = dragged.top + drag.delta + dragged.height / 2;
      const slot = others.filter((o) => o.top + o.height / 2 < centre).length;
      if (slot === drag.slot) return;
      drag.slot = slot;
      others.forEach((o, i) => {
        const above = o.top < dragged.top;
        const shift =
          above && i >= slot ? dragged.height : !above && i < slot ? -dragged.height : 0;
        o.node.style.transform = shift ? `translateY(${shift}px)` : "";
      });
    };

    function autoPan() {
      if (!drag) return;
      const r = container!.getBoundingClientRect();
      const fromTop = pointer.y - r.top;
      const fromBottom = r.bottom - pointer.y;
      const speed =
        fromTop < EDGE_ZONE
          ? MAX_PAN * Math.min(1, 1 - fromTop / EDGE_ZONE)
          : fromBottom < EDGE_ZONE
            ? -MAX_PAN * Math.min(1, 1 - fromBottom / EDGE_ZONE)
            : 0;
      if (speed) {
        camera.panBy(0, speed);
        update();
      }
      drag.raf = requestAnimationFrame(autoPan);
    }

    /** Commits the move, then glides the dropped section from where it was let go into its slot. */
    const drop = () => {
      if (!drag) return;
      const { dragged, others, all, slot, delta } = drag;
      const ids = pageRef.current.sections.map((s) => s.id);
      const from = ids.indexOf(sectionId);
      const to = dropIndex(
        ids,
        sectionId,
        others.map((o) => o.id),
        slot,
      );

      // Clear every transform *before* committing: the canvas measures section positions while
      // the move renders, and stale offsets there put the selection outline in the wrong place.
      for (const item of all) {
        item.node.style.transition = "none";
        item.node.style.transform = "";
      }
      if (to !== from) flushSync(() => dispatch({ type: "section.move", sectionId, toIndex: to }));

      const settled = measure(frame, pageRef.current).find((i) => i.id === sectionId);
      const offset = dragged.top + delta - (settled?.top ?? dragged.top);
      dragged.node.style.transform = `translateY(${offset}px)`;
      void dragged.node.offsetHeight;
      dragged.node.style.transition = `transform ${DROP_MS}ms ${EASE}, box-shadow ${DROP_MS}ms ${EASE}`;
      dragged.node.style.transform = "";
      dragged.node.style.boxShadow = "";
      settle(all, DROP_MS);
    };

    const cancel = () => {
      if (!drag) return;
      for (const item of [drag.dragged, ...drag.others]) {
        item.node.style.transition = `transform ${SHIFT_MS}ms ${EASE}, box-shadow ${SHIFT_MS}ms ${EASE}`;
        item.node.style.transform = "";
        item.node.style.boxShadow = "";
      }
      settle(drag.all, SHIFT_MS);
    };

    /** Stops listening now; the selection chrome comes back once the animation has finished. */
    const settle = (items: Item[], ms: number) => {
      stopListening();
      settleTimer = setTimeout(() => {
        items.forEach((i) => resetStyles(i.node));
        finish();
      }, ms + 20);
    };

    const onMove = (ev: PointerEvent) => {
      pointer = { x: ev.clientX, y: ev.clientY };
      if (drag) {
        ev.preventDefault();
        window.getSelection()?.removeAllRanges();
        update();
      } else if (Math.hypot(pointer.x - start.x, pointer.y - start.y) > HOLD_TOLERANCE) {
        finish();
      }
    };

    const onUp = () => {
      if (!drag) return finish();
      swallowNextClick();
      drop();
    };

    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || !drag) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      cancel();
    };

    const onCancel = () => (drag ? cancel() : finish());

    const holdTimer = setTimeout(lift, HOLD_MS);

    function stopListening() {
      clearTimeout(holdTimer);
      if (drag) cancelAnimationFrame(drag.raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey, true);
      if (container!.hasPointerCapture(pointerId)) container!.releasePointerCapture(pointerId);
      delete container!.dataset.dragging;
      setGrabbing(false);
    }

    function finish() {
      stopListening();
      clearTimeout(settleTimer);
      ring?.remove();
      const wasDragging = drag !== null;
      drag = null;
      active.current = null;
      if (useEditorStore.getState().draggingSectionId)
        useEditorStore.getState().setDraggingSection(null);
      if (wasDragging) onSettledRef.current();
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey, true);
    active.current = () => {
      if (drag) drag.all.forEach((i) => resetStyles(i.node));
      finish();
    };
  };
}
