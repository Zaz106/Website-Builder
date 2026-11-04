"use client";

import { FileText, Sparkles } from "lucide-react";
import { useProject } from "../store/projectStore";
import { useEditorStore } from "../store/editorStore";
import { Button } from "../ui/controls";
import styles from "./shell.module.css";

export function BriefView() {
  const project = useProject();
  return (
    <section className={styles.brief} aria-label="Site brief">
      <span className={styles.eyebrow}>
        <FileText size={16} /> Site direction
      </span>
      <h1>{project.name}</h1>
      <p className={styles.briefIntro}>
        A shared starting point for what this website should say, who it is for, and what it should
        achieve.
      </p>
      <p className={styles.localNotice}>
        Brief preview · AI-generated briefs are not connected yet.
      </p>
      <div className={styles.briefSections}>
        <section>
          <h2>Purpose & audience</h2>
          <p>Your client&apos;s goals, audience and main message will appear here.</p>
        </section>
        <section>
          <h2>Visual direction</h2>
          <p>
            A short summary of the tone, typography and visual references will guide the design.
          </p>
        </section>
        <section>
          <h2>Site outline</h2>
          <ul>
            {project.pages.map((page) => (
              <li key={page.id}>{page.name}</li>
            ))}
          </ul>
        </section>
      </div>
      <Button
        onClick={() => {
          useEditorStore.getState().setView("canvas");
          useEditorStore.getState().setAiDialogOpen(true);
        }}
      >
        <Sparkles size={15} /> Edit site with AI
      </Button>
    </section>
  );
}
