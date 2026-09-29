"use client";

import { useSelectedSection } from "../hooks";
import { PageSettings } from "../inspector/PageSettings";
import { SectionInspector } from "../inspector/SectionInspector";
import { SiteSettings } from "../inspector/SiteSettings";
import { useEditorStore } from "../store/editorStore";
import { useProject } from "../store/projectStore";
import styles from "./shell.module.css";

/** Inspector: properties of whatever is selected, or the site styles when nothing is. */
export function RightPanel() {
  const project = useProject();
  const selection = useEditorStore((s) => s.selection);
  const selected = useSelectedSection();
  const page = selection?.kind === "page" ? project.pages.find((p) => p.id === selection.id) : null;

  return (
    <aside className={styles.rightPanel} aria-label="Inspector">
      {selected ? (
        <SectionInspector
          key={selected.section.id}
          section={selected.section}
          content={selected.content}
          shared={selected.shared}
          slot={selected.slot}
          definition={selected.definition}
        />
      ) : page ? (
        <PageSettings page={page} />
      ) : (
        <SiteSettings />
      )}
    </aside>
  );
}
