"use client";

import { registry } from "@/blocks/registry";
import { PageRenderer } from "@/renderer";
import { Plus } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useActivePage } from "../hooks";
import { useEditorStore, VIEWPORTS } from "../store/editorStore";
import { useProject, useProjectStore } from "../store/projectStore";
import { inlineField } from "./inlineText";
import { InlineTextEditor, type InlineEdit } from "./InlineTextEditor";
import { Button } from "../ui/controls";
import { camera } from "./camera";
import styles from "./canvas.module.css";
import { SelectionOverlay, type SectionRect, type SlotRect } from "./SelectionOverlay";
import { useSectionDrag } from "./useSectionDrag";
import { World } from "./World";

export function Canvas() {
  const project = useProject();
  const page = useActivePage();
  const viewport = useEditorStore((s) => s.viewport);
  const fitRequest = useEditorStore((s) => s.fitRequest);
  const revealSectionId = useEditorStore((s) => s.revealSectionId);
  const revealPageId = useEditorStore((s) => s.revealPageId);
  const previewStates = useEditorStore((s) => s.previewStates);
  const interact = useEditorStore((s) => s.interact);
  const selection = useEditorStore((s) => s.selection);
  const { width, height } = VIEWPORTS[viewport];

  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<SectionRect[]>([]);
  const [slotRects, setSlotRects] = useState<SlotRect[]>([]);
  const hoverRef = useRef<HTMLDivElement>(null);
  const [panning, setPanning] = useState(false);
  const spaceDown = useRef(false);
  const [inlineEdit, setInlineEdit] = useState<InlineEdit | null>(null);
  const hasFitted = useRef(false);
  useLayoutEffect(() => {
    if (!revealPageId || useEditorStore.getState().draggingSectionId) return;
    const frame = frameRef.current?.querySelector<HTMLElement>(
      `[data-canvas-page="${CSS.escape(revealPageId)}"]`,
    );
    if (frame && frameRef.current) {
      const world = frameRef.current.getBoundingClientRect();
      const scale = world.width / frameRef.current.offsetWidth || 1;
      const bounds = frame.getBoundingClientRect();
      camera.reveal(
        (bounds.top - world.top) / scale,
        Math.min(frame.offsetHeight, 400),
        (bounds.left - world.left) / scale,
        frame.offsetWidth,
      );
      useEditorStore.setState({ revealPageId: null });
    }
  }, [revealPageId, project]);

  useLayoutEffect(() => {
    const el = containerRef.current!;
    camera.attach(el);
    return () => camera.detach(el);
  }, []);

  // The first fit is instant; later ones (viewport or page switch, Ctrl+0) glide.
  useLayoutEffect(() => {
    const world = frameRef.current;
    const active = world?.querySelector<HTMLElement>(
      `[data-canvas-page="${CSS.escape(useEditorStore.getState().activePageId ?? "")}"]`,
    );
    const scale = world ? world.getBoundingClientRect().width / world.offsetWidth || 1 : 1;
    const top =
      active && world
        ? (active.getBoundingClientRect().top - world.getBoundingClientRect().top) / scale
        : 0;
    const left =
      active && world
        ? (active.getBoundingClientRect().left - world.getBoundingClientRect().left) / scale
        : 0;
    camera.fit(width, hasFitted.current, top, left);
    hasFitted.current = true;
  }, [width, fitRequest]);

  useEffect(() => {
    const el = containerRef.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.wheel(e);
    };
    const onKey = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof Element &&
        e.target.closest("input, textarea, select, [contenteditable]");
      if (e.code === "Space" && !typing) {
        spaceDown.current = e.type === "keydown";
        if (e.type === "keydown") e.preventDefault();
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, []);

  // Measure sections in unscaled page coordinates; the overlay projects them to the screen.
  const measure = useCallback(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const origin = frame.getBoundingClientRect();
    const scale = origin.width / frame.offsetWidth || 1;
    const next: SectionRect[] = [];
    frame
      .querySelectorAll<HTMLElement>("[data-canvas-page] > [data-site-root] > [data-section-id]")
      .forEach((node) => {
        const r = node.getBoundingClientRect();
        next.push({
          id: node.dataset.sectionId!,
          left: (r.left - origin.left) / scale,
          top: (r.top - origin.top) / scale,
          height: r.height / scale,
        });
      });
    setRects(next);

    const { selection: current } = useEditorStore.getState();
    const slots: SlotRect[] = [];
    if (current?.kind === "section" && current.slot) {
      frame
        .querySelectorAll<HTMLElement>(
          `[data-section-id="${CSS.escape(current.id)}"] [data-slot="${CSS.escape(current.slot)}"]`,
        )
        .forEach((node) => {
          const r = node.getBoundingClientRect();
          slots.push({
            top: (r.top - origin.top) / scale,
            left: (r.left - origin.left) / scale,
            width: r.width / scale,
            height: r.height / scale,
          });
        });
    }
    setSlotRects(slots);
  }, []);

  useLayoutEffect(measure, [measure, project, page.id, viewport, selection, previewStates]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    let pending = 0;
    const schedule = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(measure);
    };
    // Observe only rendered site content, never inspector/editor chrome.
    const mutations = new MutationObserver(schedule);
    mutations.observe(frame, { childList: true, subtree: true, characterData: true });
    frame.addEventListener("load", schedule, true);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(pending);
      frame.removeEventListener("load", schedule, true);
    };
  }, [measure]);

  useEffect(() => {
    if (!revealSectionId) return;
    const rect = rects.find((r) => r.id === revealSectionId);
    if (rect) camera.reveal(rect.top, rect.height, rect.left, width);
    if (rect || !page.sections.some((s) => s.id === revealSectionId)) {
      useEditorStore.getState().clearReveal();
    }
  }, [rects, revealSectionId, page.sections, width]);

  /*
   * Clicking inside the page selects sections instead of following links or pressing buttons.
   * Clicking a named element selects its section and element together. In
   * Interact mode clicks reach the blocks (menus, accordions) but links still don't navigate.
   */
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("[data-editor-overlay]")) return;
      const editor = useEditorStore.getState();
      const pageId = target.closest<HTMLElement>("[data-canvas-page]")?.dataset.canvasPage;
      if (pageId && editor.activePageId !== pageId)
        useEditorStore.setState({ activePageId: pageId });
      if (editor.interact) {
        if (target.closest("a[href]")) e.preventDefault();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      const id = target.closest<HTMLElement>("[data-section-id]")?.dataset.sectionId;
      if (!id) {
        editor.select(null);
        return;
      }
      const slot = target.closest<HTMLElement>("[data-slot]")?.dataset.slot;
      const itemKey = target.closest<HTMLElement>("[data-item-key]")?.dataset.itemKey;
      editor.select(slot ? { kind: "section", id, slot, itemKey } : { kind: "section", id });
    };
    const onSubmit = (e: Event) => e.preventDefault();
    const onDoubleClick = (e: MouseEvent) => {
      if (useEditorStore.getState().interact) return;
      const target = e.target as HTMLElement;
      const sectionId = target.closest<HTMLElement>("[data-section-id]")?.dataset.sectionId;
      const element = target.closest<HTMLElement>("[data-slot]");
      const slot = element?.dataset.slot;
      const project = useProjectStore.getState().project;
      if (!sectionId || !slot || !element || !project || !containerRef.current) return;
      const binding = {
        sectionId,
        slot,
        itemKey: target.closest<HTMLElement>("[data-item-key]")?.dataset.itemKey,
      };
      const initial = inlineField(project, binding);
      if (!initial) return;
      e.preventDefault();
      e.stopPropagation();
      const bounds = element.getBoundingClientRect();
      const container = containerRef.current.getBoundingClientRect();
      setInlineEdit({
        target: binding,
        initial,
        left: Math.max(8, Math.min(bounds.left - container.left, container.width - 296)),
        top: Math.max(8, Math.min(bounds.top - container.top, container.height - 230)),
      });
    };
    frame.addEventListener("click", onClick, true);
    frame.addEventListener("dblclick", onDoubleClick, true);
    frame.addEventListener("submit", onSubmit, true);
    return () => {
      frame.removeEventListener("click", onClick, true);
      frame.removeEventListener("dblclick", onDoubleClick, true);
      frame.removeEventListener("submit", onSubmit, true);
    };
  }, []);

  const startSectionDrag = useSectionDrag(frameRef, containerRef, page, measure);

  const onPointerDown = (e: React.PointerEvent) => {
    const onPage = frameRef.current?.contains(e.target as Node);
    if (onPage && e.button === 0 && !spaceDown.current) {
      if (!useEditorStore.getState().interact) startSectionDrag(e);
      return;
    }
    if (e.button !== 1 && !spaceDown.current && e.button !== 0) return;
    if (!onPage && e.button === 0 && !spaceDown.current) {
      const { select, closePicker } = useEditorStore.getState();
      select(null);
      closePicker();
    }
    e.preventDefault();
    let last = { x: e.clientX, y: e.clientY };
    setPanning(true);
    const move = (ev: PointerEvent) => {
      camera.panBy(ev.clientX - last.x, ev.clientY - last.y);
      last = { x: ev.clientX, y: ev.clientY };
    };
    const up = () => {
      setPanning(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const hover = (id: string | null) => {
    if (useEditorStore.getState().hoveredSectionId !== id)
      useEditorStore.getState().hoverSection(id);
  };

  const pointer = useRef({ x: 0, y: 0, inside: false });
  const hitTest = useCallback(() => {
    const frame = frameRef.current;
    const { draggingSectionId, interact: interacting } = useEditorStore.getState();
    if (!frame || !pointer.current.inside || draggingSectionId || interacting) {
      hover(null);
      if (hoverRef.current) hoverRef.current.hidden = true;
      return;
    }
    const { x, y } = pointer.current;
    const under = document.elementsFromPoint(x, y);
    const node = under.find(
      (el): el is HTMLElement => el instanceof HTMLElement && frame.contains(el),
    );
    hover(node?.closest<HTMLElement>("[data-section-id]")?.dataset.sectionId ?? null);
    const element = node?.closest<HTMLElement>("[data-slot]");
    const outline = hoverRef.current;
    const container = containerRef.current;
    if (outline && container) {
      outline.hidden = !element;
      if (element) {
        const bounds = element.getBoundingClientRect();
        const origin = container.getBoundingClientRect();
        const gap = 3;
        Object.assign(outline.style, {
          left: `${bounds.left - origin.left - gap}px`,
          top: `${bounds.top - origin.top - gap}px`,
          width: `${bounds.width + gap * 2}px`,
          height: `${bounds.height + gap * 2}px`,
        });
      }
    }
  }, []);

  useEffect(
    () =>
      useEditorStore.subscribe((state, prev) => {
        if (state.activePageId !== prev.activePageId || state.interact !== prev.interact)
          setInlineEdit(null);
        if (state.camera !== prev.camera) {
          // Camera movement invalidates a screen-space hover. Wait for deliberate pointer
          // movement before hit-testing again so the outline cannot trail while scrolling.
          useEditorStore.getState().hoverSection(null);
          if (hoverRef.current) hoverRef.current.hidden = true;
        }
      }),
    [hitTest],
  );

  return (
    <div
      ref={containerRef}
      className={styles.canvas}
      data-editor-canvas
      data-panning={panning || undefined}
      data-interact={interact || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={(e) => {
        pointer.current = { x: e.clientX, y: e.clientY, inside: true };
        hitTest();
      }}
      onPointerLeave={() => {
        pointer.current.inside = false;
        hover(null);
        if (hoverRef.current) hoverRef.current.hidden = true;
      }}
    >
      <World source="camera">
        <div
          ref={frameRef}
          className={styles.pageWorld}
          style={{ width: project.pages.length * (width + 96) - 96 }}
        >
          {project.pages.map((framePage) => (
            <div key={framePage.id} style={{ width, flexShrink: 0 }}>
              <button
                className={styles.pageLabel}
                type="button"
                data-editor-overlay=""
                onClick={() => {
                  useEditorStore.setState({ activePageId: framePage.id });
                  useEditorStore.getState().select({ kind: "page", id: framePage.id });
                }}
              >
                {framePage.name}
              </button>
              <div
                className={styles.frame}
                data-canvas-frame=""
                data-canvas-page={framePage.id}
                style={{ width, minHeight: height, "--preview-vh": `${height}px` } as CSSProperties}
              >
                <PageRenderer
                  page={framePage}
                  theme={project.theme}
                  registry={registry}
                  assets={project.assets}
                  shared={project.shared}
                  pages={project.pages}
                  states={previewStates}
                />
                {framePage.sections.every((s) => s.hidden) && (
                  <div
                    className={styles.empty}
                    data-editor-overlay=""
                    style={{ minHeight: height }}
                  >
                    <p>This page is empty.</p>
                    <Button
                      variant="primary"
                      onClick={() => {
                        useEditorStore.setState({ activePageId: framePage.id });
                        useEditorStore.getState().openInsert(null);
                      }}
                    >
                      <Plus size={14} /> Add a section
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </World>
      <SelectionOverlay rects={rects} slotRects={slotRects} page={page} frameWidth={width} />
      <div ref={hoverRef} hidden className={styles.elementHover} aria-hidden="true" />
      {inlineEdit && (
        <InlineTextEditor
          key={`${inlineEdit.target.sectionId}:${inlineEdit.target.slot}:${inlineEdit.target.itemKey ?? ""}`}
          edit={inlineEdit}
          close={() => setInlineEdit(null)}
        />
      )}
    </div>
  );
}
