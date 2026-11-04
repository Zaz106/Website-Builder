"use client";

import { collectFontNames, googleFontsHref } from "@/core/theme";
import { useEffect, useState } from "react";
import { AiDialog } from "./ai/AiDialog";
import { Canvas } from "./canvas/Canvas";
import "./editor.css";
import { FlowView } from "./flow/FlowView";
import { useShortcuts } from "./hooks";
import { loadCurrentProject } from "./persistence/loadProject";
import { BlockPicker } from "./panels/BlockPicker";
import { useAutosave } from "./persistence/useAutosave";
import { BottomToolbar } from "./shell/BottomToolbar";
import { DesktopGate } from "./shell/DesktopGate";
import { Header } from "./shell/Header";
import { LeftPanel } from "./shell/LeftPanel";
import { RightPanel } from "./shell/RightPanel";
import { ToolRail } from "./shell/ToolRail";
import { BriefView } from "./shell/BriefView";
import { WorkspaceDialogs } from "./shell/WorkspaceDialogs";
import styles from "./shell/shell.module.css";
import { Toast } from "./shell/Toast";
import { useEditorStore } from "./store/editorStore";
import { useEditorTheme } from "./theme/useEditorTheme";
import { useProjectStore } from "./store/projectStore";
import { SettingsWorkspace } from "./shell/SettingsWorkspace";

export function EditorApp() {
  useEditorTheme();
  const loaded = useProjectStore((s) => s.project !== null);
  const project = useProjectStore((s) => s.project);
  const fontHref = project
    ? googleFontsHref(
        collectFontNames(project, Object.values(project.theme.fonts)),
        project.theme.brand?.fontWeights,
      )
    : null;
  const collapsed = useEditorStore((s) => s.leftCollapsed);
  const busy = useEditorStore((s) => s.workspaceBusy);
  const view = useEditorStore((s) => s.view);
  const [error, setError] = useState<string | null>(null);

  // Keyed on `loaded` so the project reloads if the store comes back empty (a dev hot reload
  // re-creates the store module), instead of waiting on a load that already happened.
  useEffect(() => {
    if (loaded) return;
    let cancelled = false;
    loadCurrentProject()
      .then(({ project, warnings }) => {
        if (cancelled) return;
        useProjectStore.getState().load(project);
        useEditorStore.getState().setActivePage(project.pages[0].id);
        if (warnings.length) useEditorStore.getState().showToast(warnings.join(" "));
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [loaded]);

  useAutosave();
  useShortcuts();

  return (
    <div className="editor-root" inert={busy} aria-busy={busy}>
      {fontHref && <link rel="stylesheet" href={fontHref} precedence="default" />}
      <DesktopGate />
      {loaded ? (
        <>
          <Header />
          <div className={styles.main} data-collapsed={collapsed || undefined}>
            <ToolRail />
            <LeftPanel />
            <div className={styles.canvasArea}>
              {view === "settings" ? (
                <SettingsWorkspace />
              ) : view === "brief" ? (
                <BriefView />
              ) : view === "flow" ? (
                <FlowView />
              ) : (
                <>
                  <Canvas />
                  <BlockPicker />
                </>
              )}
              {(view === "canvas" || view === "flow") && <BottomToolbar />}
            </div>
            {(view === "canvas" || view === "flow") && <RightPanel />}
          </div>
          <AiDialog />
          <WorkspaceDialogs />
          <Toast />
        </>
      ) : (
        <div className={styles.loading}>{error ?? "Loading project…"}</div>
      )}
    </div>
  );
}
