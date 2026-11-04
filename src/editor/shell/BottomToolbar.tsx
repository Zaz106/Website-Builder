"use client";

import {
  Hand,
  Laptop,
  Maximize,
  ChevronDown,
  MessageSquare,
  Monitor,
  MousePointerClick,
  Redo2,
  Smartphone,
  Tablet,
  Undo2,
} from "lucide-react";
import { activeCamera } from "../canvas/camera";
import { useEditorStore, VIEWPORTS, ZOOM_PRESETS, type Viewport } from "../store/editorStore";
import { useProjectStore } from "../store/projectStore";
import { Button, Menu } from "../ui/controls";
import styles from "./shell.module.css";

const ICONS: Record<Viewport, typeof Monitor> = {
  mobile: Smartphone,
  tablet: Tablet,
  laptop: Laptop,
  desktop: Monitor,
};

/** Floating canvas controls: history, viewport width, interact mode and zoom. */
export function BottomToolbar() {
  const view = useEditorStore((s) => s.view);
  const viewport = useEditorStore((s) => s.viewport);
  const zoom = useEditorStore((s) => (s.view === "flow" ? s.flowCamera : s.camera).zoom);
  const interact = useEditorStore((s) => s.interact);
  const canUndo = useProjectStore((s) => s.past.length > 0);
  const canRedo = useProjectStore((s) => s.future.length > 0);
  const { setViewport, requestFit, setInteract } = useEditorStore.getState();
  const onPage = view === "canvas";

  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Canvas">
      <Button
        icon
        variant="ghost"
        title="Undo (Ctrl+Z)"
        aria-label="Undo"
        disabled={!canUndo}
        onClick={() => useProjectStore.getState().undo()}
      >
        <Undo2 size={16} />
      </Button>
      <Button
        icon
        variant="ghost"
        title="Redo (Ctrl+Shift+Z)"
        aria-label="Redo"
        disabled={!canRedo}
        onClick={() => useProjectStore.getState().redo()}
      >
        <Redo2 size={16} />
      </Button>
      {onPage && (
        <>
          <span className={styles.toolbarDivider} />
          {(Object.keys(VIEWPORTS) as Viewport[]).map((v) => {
            const Icon = ICONS[v];
            return (
              <Button
                key={v}
                icon
                variant="ghost"
                active={v === viewport}
                title={`${VIEWPORTS[v].label} · ${VIEWPORTS[v].width}px`}
                aria-label={VIEWPORTS[v].label}
                aria-pressed={v === viewport}
                onClick={() => setViewport(v)}
              >
                <Icon size={16} />
              </Button>
            );
          })}
          <span className={styles.toolbarDivider} />
          <Button
            icon
            variant="ghost"
            active={interact}
            aria-pressed={interact}
            title={
              interact
                ? "Back to editing (select sections)"
                : "Interact: click menus, accordions and tabs"
            }
            aria-label="Interact mode"
            onClick={() => setInteract(!interact)}
          >
            {interact ? <Hand size={16} /> : <MousePointerClick size={16} />}
          </Button>
        </>
      )}
      <span className={styles.toolbarDivider} />
      <Menu
        placement="top"
        trigger={({ toggle }) => (
          <button
            type="button"
            className={styles.zoomValue}
            aria-label="Zoom presets"
            title="Zoom presets"
            onClick={toggle}
          >
            {Math.round(zoom * 100)}% <ChevronDown size={12} aria-hidden="true" />
          </button>
        )}
        items={[
          ...ZOOM_PRESETS.map((z) => ({
            label: `${Math.round(z * 100)}%`,
            onSelect: () => activeCamera().zoomTo(z),
          })),
          { label: "Fit to screen", hint: "Ctrl 0", onSelect: requestFit },
        ]}
      />
      <Button
        icon
        variant="ghost"
        title="Notes — private to this browser"
        aria-label="Personal notes"
        onClick={() => useEditorStore.getState().setWorkspaceDialog("notes")}
      >
        <MessageSquare size={16} />
      </Button>
      <Button
        icon
        variant="ghost"
        title="Fit to screen (Ctrl 0)"
        aria-label="Fit to screen"
        onClick={requestFit}
      >
        <Maximize size={15} />
      </Button>
    </div>
  );
}
