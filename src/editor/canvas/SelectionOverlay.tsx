"use client";

import { registry } from "@/blocks/registry";
import { createId, type PageDocument } from "@/core/project";
import { ArrowDown, ArrowUp, Copy, EyeOff, Replace, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { canvasInsetRight, inspectorFor } from "../shell/layout";
import { useEditorStore, VIEWPORTS } from "../store/editorStore";
import { dispatch } from "../store/projectStore";
import { useProject } from "../store/projectStore";
import styles from "./canvas.module.css";

export type SectionRect = { id: string; left: number; top: number; height: number };
/** A selected slot's element, in unscaled page coordinates. Repeating slots have several. */
export type SlotRect = { top: number; left: number; width: number; height: number };

type Props = {
  rects: SectionRect[];
  slotRects: SlotRect[];
  page: PageDocument;
  frameWidth: number;
};

const EDGE = 8;
const LABEL_HEIGHT = 22;
const TOOL_SIZE = 28;
const TOOLBAR_PADDING = 4;

/**
 * Hover and selection chrome, drawn in screen space on top of the canvas so it keeps a constant
 * size at every zoom level. Labels sit outside the page on the left and tools on the right; both
 * stick to the visible part of a tall section and clamp to the screen edge when zoomed in.
 */
export function SelectionOverlay({ rects, slotRects, page, frameWidth }: Props) {
  const document = useProject();
  const { x, y, zoom } = useEditorStore((s) => s.camera);
  const selection = useEditorStore((s) => s.selection);
  const hovered = useEditorStore((s) => s.hoveredSectionId);
  const dragging = useEditorStore((s) => s.draggingSectionId !== null);
  const viewport = useEditorStore((s) => s.viewport);
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0, insetRight: 0 });

  useEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(() =>
      setSize({ width: el.clientWidth, height: el.clientHeight, insetRight: canvasInsetRight(el) }),
    );
    observer.observe(el);
    const inspector = inspectorFor(el);
    if (inspector) observer.observe(inspector);
    return () => observer.disconnect();
  }, []);

  const selectedId = selection?.kind === "section" ? selection.id : null;
  const activeRect = rects.find((r) => page.sections.some((s) => s.id === r.id));
  const left =
    x +
    (activeRect?.left ?? document.pages.findIndex((p) => p.id === page.id) * (frameWidth + 96)) *
      zoom;
  const width = frameWidth * zoom;
  const visibleRight = size.width - size.insetRight;

  const project = (rect: SectionRect) => ({
    left: x + rect.left * zoom,
    top: y + rect.top * zoom,
    height: rect.height * zoom,
  });
  /** Keeps an item of `itemHeight` inside both the section and the screen, top-aligned. */
  const stick = (top: number, height: number, itemHeight: number) =>
    Math.max(Math.min(Math.max(top, EDGE), top + height - itemHeight), top);

  const labelFor = (id: string) => {
    const section = document.pages.flatMap((p) => p.sections).find((s) => s.id === id);
    if (!section) return "";
    const name = section.name ?? registry.get(section.variant)?.label ?? section.variant;
    return section.sharedId ? `◆ ${name}` : name;
  };

  // While a section is being dragged the page itself shows what's happening.
  const hoverRect =
    hovered && hovered !== selectedId && !dragging ? rects.find((r) => r.id === hovered) : null;
  const editingElement = selection?.kind === "section" && !!selection.slot;
  const selectedRect =
    selectedId && !dragging && !editingElement && !hoverRect
      ? rects.find((r) => r.id === selectedId)
      : null;
  const selected = selectedId ? page.sections.find((s) => s.id === selectedId) : null;

  const label = (rect: SectionRect, kind: "hover" | "selected") => {
    const box = project(rect);
    return (
      <div
        className={styles.labelLane}
        style={{
          top: stick(box.top, box.height, LABEL_HEIGHT),
          width: Math.max(0, box.left - EDGE * 2),
        }}
      >
        <span className={styles.label} data-kind={kind}>
          {labelFor(rect.id)}
        </span>
      </div>
    );
  };

  const frameTop =
    y + (rects.find((r) => page.sections.some((s) => s.id === r.id))?.top ?? 0) * zoom;
  const { label: viewportLabel } = VIEWPORTS[viewport];

  return (
    <div ref={ref} className={styles.overlay}>
      <div
        className={styles.frameLabel}
        style={{ left: Math.max(EDGE, left), top: frameTop - LABEL_HEIGHT - 4 }}
      >
        {page.name}
        <span>
          {viewportLabel} · {frameWidth}px
        </span>
      </div>

      {hoverRect && (
        <>
          <div
            className={`${styles.outline} ${styles.sectionOutline}`}
            style={{
              left: project(hoverRect).left - 2,
              width: width + 4,
              top: project(hoverRect).top - 2,
              height: project(hoverRect).height + 4,
            }}
          />
        </>
      )}

      {selectedRect && selected && (
        <>
          <div
            className={`${styles.outline} ${styles.sectionOutline} ${styles.selected}`}
            style={{
              left: project(selectedRect).left - 2,
              width: width + 4,
              top: project(selectedRect).top - 2,
              height: project(selectedRect).height + 4,
            }}
          />
          {label(selectedRect, "selected")}
          {slotRects.map((r, i) => (
            <div
              key={i}
              className={`${styles.outline} ${styles.slotOutline}`}
              style={{
                left: x + r.left * zoom - 3,
                top: y + r.top * zoom - 3,
                width: r.width * zoom + 6,
                height: r.height * zoom + 6,
              }}
            />
          ))}
          {!(selection?.kind === "section" && selection.slot) && (
            <SectionTools
              page={page}
              sectionId={selected.id}
              place={(toolbarHeight) => {
                const box = project(selectedRect);
                const toolbarWidth = TOOL_SIZE + TOOLBAR_PADDING * 2 + 2;
                return {
                  left: Math.max(
                    EDGE,
                    Math.min(box.left + width + EDGE, visibleRight - toolbarWidth - EDGE),
                  ),
                  top: stick(box.top, box.height, toolbarHeight),
                };
              }}
            />
          )}
        </>
      )}

      {editingElement &&
        slotRects.map((r, i) => (
          <div
            key={i}
            className={`${styles.outline} ${styles.slotOutline}`}
            style={{
              left: x + r.left * zoom - 3,
              top: y + r.top * zoom - 3,
              width: r.width * zoom + 6,
              height: r.height * zoom + 6,
            }}
          />
        ))}
    </div>
  );
}

function SectionTools({
  page,
  sectionId,
  place,
}: {
  page: PageDocument;
  sectionId: string;
  place: (toolbarHeight: number) => { left: number; top: number };
}) {
  const index = page.sections.findIndex((s) => s.id === sectionId);
  const section = page.sections[index];
  const definition = registry.get(section.variant);
  const pinned = !!definition?.placement;
  const swappable = registry.variantsOf(section.type).length > 1;
  const single = definition?.maxPerPage === 1;

  const tools: {
    key: string;
    title: string;
    icon: ReactNode;
    disabled?: boolean;
    run: () => void;
  }[] = [];
  if (swappable)
    tools.push({
      key: "swap",
      title: "Change block",
      icon: <Replace size={14} />,
      run: () => useEditorStore.getState().openReplace(),
    });
  if (!pinned) {
    tools.push(
      {
        key: "up",
        title: "Move up (Alt+↑)",
        icon: <ArrowUp size={14} />,
        disabled: index <= 0 || !!registry.get(page.sections[index - 1]?.variant)?.placement,
        run: () => dispatch({ type: "section.move", sectionId, toIndex: index - 1 }),
      },
      {
        key: "down",
        title: "Move down (Alt+↓)",
        icon: <ArrowDown size={14} />,
        disabled:
          index >= page.sections.length - 1 ||
          !!registry.get(page.sections[index + 1]?.variant)?.placement,
        run: () => dispatch({ type: "section.move", sectionId, toIndex: index + 1 }),
      },
    );
  }
  if (!single)
    tools.push({
      key: "duplicate",
      title: "Duplicate (Ctrl+D)",
      icon: <Copy size={14} />,
      run: () => {
        const newSectionId = createId("sec");
        if (dispatch({ type: "section.duplicate", sectionId, newSectionId }))
          useEditorStore.getState().select({ kind: "section", id: newSectionId }, { reveal: true });
      },
    });
  tools.push(
    {
      key: "hide",
      title: "Hide",
      icon: <EyeOff size={14} />,
      run: () => dispatch({ type: "section.update", sectionId, hidden: true }),
    },
    {
      key: "delete",
      title: "Delete (Del)",
      icon: <Trash2 size={14} />,
      run: () => {
        if (dispatch({ type: "section.remove", sectionId })) useEditorStore.getState().select(null);
      },
    },
  );

  const height = tools.length * TOOL_SIZE + (tools.length - 1) * 2 + TOOLBAR_PADDING * 2 + 2;

  return (
    <div className={styles.toolbar} style={place(height)} role="toolbar" aria-label="Section">
      {tools.map((tool) => (
        <button
          key={tool.key}
          type="button"
          title={tool.title}
          aria-label={tool.title}
          disabled={tool.disabled}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={tool.run}
        >
          {tool.icon}
        </button>
      ))}
    </div>
  );
}
