"use client";

import { ChevronRight, Component, LayoutGrid, Plus, Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { useActivePage } from "../hooks";
import { useEditorStore } from "../store/editorStore";
import { useProject } from "../store/projectStore";
import { CATEGORIES } from "./catalog";
import { insertShared } from "./insertBlock";
import styles from "./panels.module.css";

const HOVER_INTENT_MS = 140;

/**
 * The "Add" tab: a compact category list. Choosing a category (or searching) opens the block
 * flyout beside the panel, so browsing thumbnails never reflows this list.
 */
export function LibraryPanel() {
  const picker = useEditorStore((s) => s.blockPicker);
  const { openInsert } = useEditorStore.getState();
  const insert = picker?.mode === "insert" ? picker : null;
  const hoverTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  return (
    <div className={styles.library}>
      <label className={styles.search} data-editor-field>
        <Search size={14} />
        <input
          value={insert?.query ?? ""}
          placeholder="Search blocks"
          aria-label="Search blocks"
          onChange={(e) => openInsert(null, e.target.value)}
        />
      </label>
      <nav className={styles.categoryList} aria-label="Block categories">
        <button
          type="button"
          className={styles.categoryRow}
          data-active={(insert && !insert.category && !insert.query) || undefined}
          onClick={() => openInsert(null)}
        >
          <LayoutGrid size={14} className={styles.categoryIcon} />
          All blocks
          <ChevronRight size={14} className={styles.categoryChevron} />
        </button>
        {CATEGORIES.map(({ category, blocks }) => (
          <button
            key={category}
            type="button"
            className={styles.categoryRow}
            data-active={insert?.category === category || undefined}
            onClick={() => openInsert(category)}
            onPointerEnter={() => {
              // Once the flyout is open, resting on a row switches category like a menu. The delay
              // keeps a quick pass over the list (e.g. heading for the tabs) from flipping it.
              clearTimeout(hoverTimer.current);
              hoverTimer.current = window.setTimeout(() => {
                const current = useEditorStore.getState().blockPicker;
                if (current?.mode === "insert" && !current.query && current.category !== category)
                  openInsert(category);
              }, HOVER_INTENT_MS);
            }}
            onPointerLeave={() => clearTimeout(hoverTimer.current)}
          >
            <span className={styles.categoryIcon} />
            {category}
            <span className={styles.itemMeta}>{blocks.length}</span>
            <ChevronRight size={14} className={styles.categoryChevron} />
          </button>
        ))}
      </nav>
      <SharedList />
    </div>
  );
}

/** Shared components, so one can be placed on another page; edits reach every copy. */
function SharedList() {
  const shared = Object.values(useProject().shared);
  const page = useActivePage();
  if (shared.length === 0) return null;
  return (
    <nav className={styles.categoryList} aria-label="Shared components">
      <div className={styles.listLabel}>Shared</div>
      {shared.map((component) => (
        <button
          key={component.id}
          type="button"
          className={styles.categoryRow}
          title="Add a copy of this shared component"
          onClick={() => insertShared(page, component.id)}
        >
          <Component size={14} className={styles.categoryIcon} />
          <span className={styles.itemName}>{component.name}</span>
          <Plus size={14} className={styles.categoryChevron} />
        </button>
      ))}
    </nav>
  );
}
