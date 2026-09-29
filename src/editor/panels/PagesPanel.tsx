"use client";

import { createId, pagePath } from "@/core/project";
import { PAGE_TEMPLATES, type PageTemplate } from "@/core/project/templates";
import { Copy, FilePlus, Home, Settings2, Trash2 } from "lucide-react";
import { useActivePage } from "../hooks";
import { useEditorStore } from "../store/editorStore";
import { dispatch, useProject } from "../store/projectStore";
import { Button } from "../ui/controls";
import styles from "./panels.module.css";

export function PagesPanel() {
  const project = useProject();
  const active = useActivePage();
  const selection = useEditorStore((s) => s.selection);
  const { setActivePage, select } = useEditorStore.getState();

  const addPage = () => {
    const pageId = createId("page");
    if (dispatch({ type: "page.add", name: `Page ${project.pages.length + 1}`, pageId })) {
      setActivePage(pageId);
      select({ kind: "page", id: pageId });
    }
  };

  return (
    <div className={styles.list}>
      <div className={styles.listHeader}>
        <span>Pages</span>
        <Button size="small" variant="ghost" onClick={addPage}>
          <FilePlus size={13} /> New page
        </Button>
      </div>
      <div className={styles.listHeader}>
        {Object.entries(PAGE_TEMPLATES).map(([template, definition]) => <Button key={template} size="small" onClick={() => {
          const pageId = createId("page");
          if (dispatch({ type: "page.add", pageId, name: definition.label, template: template as PageTemplate })) {
            setActivePage(pageId); select({ kind: "page", id: pageId });
          }
        }}>{definition.label}</Button>)}
      </div>
      {project.pages.map((page) => {
        const isHome = page.slug === "";
        return (
          <div
            key={page.id}
            className={styles.item}
            data-active={page.id === active.id || undefined}
            data-selected={(selection?.kind === "page" && selection.id === page.id) || undefined}
          >
            <button
              type="button"
              className={styles.itemMain}
              onClick={() => setActivePage(page.id)}
            >
              {isHome ? <Home size={14} /> : <span className={styles.itemIconSpacer} />}
              <span className={styles.itemName}>{page.name}</span>
              <span className={styles.itemMeta}>{pagePath(page)}</span>
            </button>
            <div className={styles.itemActions}>
              <Button
                size="small"
                icon
                variant="ghost"
                title="Page settings"
                aria-label={`${page.name} settings`}
                onClick={() => {
                  setActivePage(page.id);
                  select({ kind: "page", id: page.id });
                }}
              >
                <Settings2 size={13} />
              </Button>
              <Button
                size="small"
                icon
                variant="ghost"
                title="Duplicate page"
                aria-label={`Duplicate ${page.name}`}
                onClick={() => {
                  const newPageId = createId("page");
                  if (dispatch({ type: "page.duplicate", pageId: page.id, newPageId })) {
                    setActivePage(newPageId);
                  }
                }}
              >
                <Copy size={13} />
              </Button>
              {!isHome && (
                <Button
                  size="small"
                  icon
                  variant="danger"
                  title="Delete page"
                  aria-label={`Delete ${page.name}`}
                  onClick={() => {
                    if (!confirm(`Delete "${page.name}"? You can undo this.`)) return;
                    dispatch({ type: "page.remove", pageId: page.id });
                  }}
                >
                  <Trash2 size={13} />
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
