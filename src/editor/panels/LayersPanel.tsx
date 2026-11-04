"use client";

import { registry } from "@/blocks/registry";
import {
  Component,
  ChevronRight,
  Eye,
  EyeOff,
  Plus,
  Type,
  Image as ImageIcon,
  MousePointer2,
  Box,
} from "lucide-react";
import { Fragment, useState } from "react";
import { resolveShared } from "@/core/project";
import { useActivePage } from "../hooks";
import { useEditorStore } from "../store/editorStore";
import { dispatch, useProject } from "../store/projectStore";
import { Button } from "../ui/controls";
import { Select } from "../ui/Select";
import styles from "./panels.module.css";

export function LayersPanel() {
  const page = useActivePage();
  const project = useProject();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const selection = useEditorStore((s) => s.selection);
  const hovered = useEditorStore((s) => s.hoveredSectionId);
  const { select, hoverSection, openInsert } = useEditorStore.getState();
  return (
    <div className={styles.list}>
      <div className={styles.listHeader}>
        <Select
          aria-label="Layers page"
          variant="ghost"
          className={styles.contextSelect}
          value={page.id}
          options={project.pages.map((item) => ({ value: item.id, label: item.name }))}
          onChange={(id) => useEditorStore.getState().setActivePage(id)}
        />
        <Button size="small" variant="ghost" onClick={() => openInsert(null)}>
          <Plus size={13} /> Add
        </Button>
      </div>
      {page.sections.length === 0 && (
        <p className={styles.emptyNote}>No sections on this page yet.</p>
      )}
      {page.sections.map((section) => {
        const content = resolveShared(section, project.shared);
        const def = registry.get(content.variant);
        const slots = Object.entries(def?.design?.slots ?? {});
        const selected = selection?.kind === "section" && selection.id === section.id;
        return (
          <Fragment key={section.id}>
            <div
              className={styles.item}
              data-layer-row=""
              data-selected={selected || undefined}
              data-hovered={(hovered === section.id && !selected) || undefined}
              data-hidden={section.hidden || undefined}
              onPointerEnter={() => hoverSection(section.id)}
              onPointerLeave={() => hoverSection(null)}
            >
              <Button
                data-no-drag=""
                icon
                size="small"
                variant="ghost"
                aria-label={`Elements of ${section.name ?? def?.label ?? section.variant}`}
                aria-expanded={!!expanded[section.id]}
                disabled={!slots.length}
                onClick={() =>
                  setExpanded((current) => ({ ...current, [section.id]: !current[section.id] }))
                }
              >
                <ChevronRight
                  size={12}
                  style={{ transform: expanded[section.id] ? "rotate(90deg)" : undefined }}
                />
              </Button>
              <button
                type="button"
                className={styles.itemMain}
                title={section.name ?? def?.label ?? section.variant}
                onClick={() => select({ kind: "section", id: section.id }, { reveal: true })}
              >
                <span className={styles.itemName}>
                  {section.name ?? def?.label ?? section.variant}
                </span>
                <span className={styles.itemMeta}>
                  {section.sharedId && <Component size={12} aria-label="Shared component" />}
                  {section.sharedId ? "Shared" : (def?.category ?? "Missing")}
                </span>
              </button>
              <div
                className={styles.itemActions}
                data-visible={section.hidden || undefined}
                data-no-drag=""
              >
                <Button
                  size="small"
                  icon
                  variant="ghost"
                  title={section.hidden ? "Show" : "Hide"}
                  aria-label={section.hidden ? "Show section" : "Hide section"}
                  onClick={() =>
                    dispatch({
                      type: "section.update",
                      sectionId: section.id,
                      hidden: !section.hidden,
                    })
                  }
                >
                  {section.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                </Button>
              </div>
            </div>
            {expanded[section.id] && (
              <div
                className={styles.layerElements}
                aria-label={`Elements in ${section.name ?? def?.label ?? section.variant}`}
              >
                {slots.map(([name, slot]) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={selected && selection.slot === name}
                    onClick={() =>
                      select({ kind: "section", id: section.id, slot: name }, { reveal: true })
                    }
                  >
                    {slot.role === "image" ? (
                      <ImageIcon size={14} aria-hidden="true" />
                    ) : slot.role === "button" ? (
                      <MousePointer2 size={14} aria-hidden="true" />
                    ) : ["heading", "subheading", "body"].includes(slot.role) ? (
                      <Type size={14} aria-hidden="true" />
                    ) : (
                      <Box size={14} aria-hidden="true" />
                    )}
                    {slot.label}
                  </button>
                ))}
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
