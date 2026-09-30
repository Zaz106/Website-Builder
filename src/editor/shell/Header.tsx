"use client";

import { pagePath } from "@/core/project";
import { OpenAI } from "@lobehub/icons";
import { Check, CloudOff, Download, Eye, Loader2, Moon, Sun, Sparkles } from "lucide-react";
import { useState } from "react";
import { downloadExport, type ExportTarget } from "../export/downloadExport";
import { useActivePage } from "../hooks";
import { repository } from "../persistence/repository";
import { useEditorStore } from "../store/editorStore";
import { dispatch, useProject } from "../store/projectStore";
import { Button, Menu, Segmented } from "../ui/controls";
import { useDraft } from "../ui/useDraft";
import { useEditorTheme } from "../theme/useEditorTheme";
import styles from "./shell.module.css";

export function Header() {
  const { theme, toggle: toggleTheme } = useEditorTheme();
  const project = useProject();
  const page = useActivePage();
  const aiBusy = useEditorStore((s) => s.aiBusy);
  const view = useEditorStore((s) => s.view);
  const setView = useEditorStore((s) => s.setView);
  const [exporting, setExporting] = useState<ExportTarget | null>(null);

  const openPreview = async () => {
    await repository.save(project);
    window.open(`/preview?page=${encodeURIComponent(pagePath(page))}`, "_blank");
  };

  const runExport = async (target: ExportTarget) => {
    setExporting(target);
    try {
      await downloadExport(project, target);
      useEditorStore.getState().showToast("Export downloaded");
    } catch (error) {
      useEditorStore.getState().showToast((error as Error).message, "error");
    } finally {
      setExporting(null);
    }
  };

  return (
    <header className={styles.header}>
      <div className={styles.headerLeft}>
        <span className={styles.brandMark} role="img" aria-label="OpenAI">
          <OpenAI size={22} aria-hidden="true" />
          <OpenAI.Text size={19} aria-hidden="true" className={styles.brandText} />
        </span>
        <span className={styles.betaBadge}>Beta</span>
      </div>

      <div className={styles.headerCenter}>
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: "canvas", label: "Canvas", title: "What the site looks like" },
            { value: "flow", label: "Flow", title: "How pages connect and what blocks do" },
          ]}
        />
      </div>

      <div className={styles.headerRight}>
        <Button
          icon
          variant="ghost"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          {theme === "dark" ? (
            <Sun size={16} aria-hidden="true" />
          ) : (
            <Moon size={16} aria-hidden="true" />
          )}
        </Button>
        <Button disabled={aiBusy} onClick={() => useEditorStore.getState().setAiDialogOpen(true)}>
          {aiBusy ? <Loader2 size={14} className="editor-spin" /> : <Sparkles size={14} />}
          AI
        </Button>
        <Button onClick={openPreview}>
          <Eye size={14} /> Preview
        </Button>
        <Menu
          trigger={({ toggle }) => (
            <Button variant="primary" disabled={!!exporting} onClick={toggle}>
              {exporting ? <Loader2 size={14} className="editor-spin" /> : <Download size={14} />}
              Export
            </Button>
          )}
          items={[
            {
              label: "Next.js",
              hint: "App Router, static pages, ready for Vercel",
              onSelect: () => runExport("next"),
            },
            {
              label: "React + Vite",
              hint: "Single-page app, deploy anywhere",
              onSelect: () => runExport("vite"),
            },
          ]}
        />
      </div>
    </header>
  );
}

export function ProjectName({ name }: { name: string }) {
  const [draft, setDraft] = useDraft(name);

  const commit = () => {
    if (draft.trim() && draft !== name) dispatch({ type: "project.rename", name: draft });
    else setDraft(name);
  };

  return (
    <input
      className={styles.projectName}
      value={draft}
      aria-label="Project name"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setDraft(name);
          e.currentTarget.blur();
        }
      }}
    />
  );
}

/** Stays quiet unless something's happening: "Saving…", then a "Saved" that fades away. */
export function SaveIndicator() {
  const status = useEditorStore((s) => s.saveStatus);
  const lastSavedAt = useEditorStore((s) => s.lastSavedAt);

  if (status === "error") {
    return (
      <span className={styles.saveStatus} data-tone="error" role="status">
        <CloudOff size={13} /> Not saved
      </span>
    );
  }
  if (status !== "saved") {
    return (
      <span className={styles.saveStatus} role="status">
        <Loader2 size={13} className="editor-spin" /> Saving…
      </span>
    );
  }
  if (!lastSavedAt) return null;
  return (
    <span key={lastSavedAt} className={styles.saveStatus} data-fade="" role="status">
      <Check size={13} /> Saved
    </span>
  );
}
