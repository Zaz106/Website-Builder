"use client";

import { PanelLeftClose } from "lucide-react";
import { StylePanel } from "./StylePanel";
import { LayersPanel } from "../panels/LayersPanel";
import { LibraryPanel } from "../panels/LibraryPanel";
import { PagesPanel } from "../panels/PagesPanel";
import { MediaLibrary } from "../panels/MediaLibrary";
import { Button } from "../ui/controls";
import { useEditorStore } from "../store/editorStore";
import { useProject } from "../store/projectStore";
import { ProjectName, SaveIndicator } from "./Header";
import { ProjectMenu } from "./ProjectMenu";
import styles from "./shell.module.css";

const TITLES = {
  pages: "Site",
  layers: "Layers",
  styles: "Styles",
  add: "Insert",
  media: "Library",
};

/** One contextual panel beside the tool rail; no second set of website state. */
export function LeftPanel() {
  const tab = useEditorStore((s) => s.leftTab);
  const project = useProject();
  const collapsed = useEditorStore((s) => s.leftCollapsed);
  const error = useEditorStore((s) => s.saveStatus === "error");
  return (
    <aside className={styles.leftPanel} aria-label="Structure" hidden={collapsed}>
      <div className={styles.projectHeading}>
        <ProjectName name={project.name} />
        <ProjectMenu />
        {error && <SaveIndicator />}
      </div>
      <div className={styles.panelHeading}>
        <h2 className={styles.panelTitle}>{TITLES[tab]}</h2>
        <Button
          icon
          variant="ghost"
          className={styles.flatIcon}
          aria-label="Collapse panel"
          onClick={() => useEditorStore.setState({ leftCollapsed: true })}
        >
          <PanelLeftClose size={17} aria-hidden="true" />
        </Button>
      </div>
      <div className={styles.panelBody}>
        {tab === "pages" && <PagesPanel />}
        {tab === "layers" && <LayersPanel />}
        {tab === "add" && <LibraryPanel />}
        {tab === "styles" && <StylePanel />}
        {tab === "media" && <MediaLibrary />}
      </div>
    </aside>
  );
}
