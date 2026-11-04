"use client";

import { pagePath } from "@/core/project";
import { OpenAI } from "@lobehub/icons";
import {
  Check,
  CloudOff,
  Download,
  Eye,
  Loader2,
  Moon,
  Sun,
  Settings2,
  Share2,
} from "lucide-react";
import { useState } from "react";
import { downloadExport, type ExportTarget } from "../export/downloadExport";
import { useActivePage } from "../hooks";
import { flushAutosave } from "../persistence/useAutosave";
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
  const aiOpen = useEditorStore((s) => s.aiDialogOpen);
  const setView = useEditorStore((s) => s.setView);
  const [exporting, setExporting] = useState<ExportTarget | null>(null);

  const openPreview = async () => {
    const preview = window.open("about:blank", "_blank");
    try {
      await flushAutosave();
      if (preview) preview.location.href = `/preview?page=${encodeURIComponent(pagePath(page))}`;
    } catch (error) {
      preview?.close();
      useEditorStore.getState().showToast((error as Error).message, "error");
    }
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
          value={aiOpen ? "ai" : view === "styles" || view === "settings" ? "canvas" : view}
          onChange={(next: "brief" | "canvas" | "flow" | "ai") => {
            if (next === "ai") {
              setView("canvas");
              useEditorStore.getState().setAiDialogOpen(true);
            } else setView(next);
          }}
          options={[
            { value: "brief", label: "Brief", title: "The direction for this site" },
            { value: "canvas", label: "Canvas", title: "What the site looks like" },
            { value: "flow", label: "Flow", title: "How pages connect and what blocks do" },
            { value: "ai", label: aiBusy ? "Editing…" : "AI", title: "Edit your site with AI" },
          ]}
        />
      </div>

      <div className={styles.headerRight}>
        <Button
          icon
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
        <Button
          icon
          aria-label="Site settings"
          title="Site settings"
          onClick={() => {
            useEditorStore.getState().select(null);
            setView("settings");
          }}
        >
          <Settings2 size={16} />
        </Button>
        <Button
          icon
          aria-label="Share site"
          title="Share site"
          onClick={() => useEditorStore.getState().setWorkspaceDialog("share")}
        >
          <Share2 size={16} />
        </Button>
        <Button icon aria-label="Preview" title="Preview" onClick={openPreview}>
          <Eye size={16} />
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
