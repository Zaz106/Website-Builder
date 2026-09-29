"use client";

import { FileText, Layers, Plus } from "lucide-react";
import { LayersPanel } from "../panels/LayersPanel";
import { LibraryPanel } from "../panels/LibraryPanel";
import { PagesPanel } from "../panels/PagesPanel";
import { useEditorStore, type LeftTab } from "../store/editorStore";
import { Segmented } from "../ui/controls";
import styles from "./shell.module.css";

const TABS = [
  {
    value: "pages",
    label: (
      <>
        <FileText size={13} /> Pages
      </>
    ),
  },
  {
    value: "layers",
    label: (
      <>
        <Layers size={13} /> Layers
      </>
    ),
  },
  {
    value: "add",
    label: (
      <>
        <Plus size={13} /> Add
      </>
    ),
  },
] as const satisfies readonly { value: LeftTab; label: React.ReactNode }[];

/** Structure: what the site is made of. */
export function LeftPanel() {
  const tab = useEditorStore((s) => s.leftTab);
  return (
    <aside className={styles.leftPanel} aria-label="Structure">
      <div className={styles.panelTabs}>
        <Segmented
          label="Structure panel"
          value={tab}
          options={TABS}
          onChange={useEditorStore.getState().setLeftTab}
        />
      </div>
      <div className={styles.panelBody}>
        {tab === "pages" && <PagesPanel />}
        {tab === "layers" && <LayersPanel />}
        {tab === "add" && <LibraryPanel />}
      </div>
    </aside>
  );
}
