"use client";

import { resolveContent, type AnyBlockDefinition } from "@/core/blocks";
import type { SectionInstance } from "@/core/project";
import type { SiteTheme } from "@/core/theme";
import { Check, X } from "lucide-react";
import { createContext, use, useMemo } from "react";
import { useActivePage, useSelectedSection } from "../hooks";
import { useEditorStore } from "../store/editorStore";
import { dispatch, useProject } from "../store/projectStore";
import { Button } from "../ui/controls";
import { pressable } from "../ui/pressable";
import { useLatest, usePresence } from "../ui/usePresence";
import { BlockThumbnail } from "./BlockThumbnail";
import { CATEGORIES, searchBlocks, variantsOf } from "./catalog";
import { insertBlock, replacementTarget } from "./insertBlock";
import styles from "./panels.module.css";

const THUMB_WIDTH = 300;

/**
 * Insertion opens beside Library; replacement overlays the right inspector.
 * Replace mode shows every layout of the selected section's type, previewed with that
 * section's own content, and swaps on click (undoable, so it's safe to flip through).
 */
export function BlockPicker() {
  const current = useEditorStore((s) => s.blockPicker);
  const picker = useLatest(current);
  const presence = usePresence(current !== null);
  if (!presence.mounted || !picker) return null;
  return (
    <ClosingContext value={presence.closing}>
      {picker.mode === "insert" ? (
        <InsertFlyout category={picker.category} query={picker.query} />
      ) : (
        <ReplaceFlyout />
      )}
    </ClosingContext>
  );
}

const ClosingContext = createContext(false);

function Flyout({
  title,
  subtitle,
  children,
  mode = "insert",
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  mode?: "insert" | "replace";
}) {
  const closing = use(ClosingContext);
  return (
    <aside
      className={styles.flyout}
      aria-label={title}
      data-mode={mode}
      data-closing={closing || undefined}
    >
      <header className={styles.flyoutHeader}>
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <Button
          size="small"
          icon
          variant="ghost"
          aria-label="Close"
          title="Close (Esc)"
          onClick={useEditorStore.getState().closePicker}
        >
          <X size={14} />
        </Button>
      </header>
      <div className={styles.flyoutBody}>{children}</div>
    </aside>
  );
}

function InsertFlyout({ category, query }: { category: string | null; query: string }) {
  const project = useProject();
  const page = useActivePage();

  const add = (def: AnyBlockDefinition) => {
    if (insertBlock(page, def)) useEditorStore.getState().closePicker();
  };

  const card = (def: AnyBlockDefinition) => {
    const replaces = replacementTarget(page, def);
    return (
      <BlockCard
        key={def.variant}
        definition={def}
        theme={project.theme}
        badge={
          replaces
            ? replaces.variant === def.variant
              ? "On this page"
              : "Replaces current"
            : undefined
        }
        onClick={() => add(def)}
      />
    );
  };

  if (query.trim()) {
    const results = searchBlocks(query);
    return (
      <Flyout
        title="Search"
        subtitle={`${results.length} result${results.length === 1 ? "" : "s"} for “${query.trim()}”`}
      >
        {results.map(card)}
        {results.length === 0 && (
          <p className={styles.emptyNote}>Try another word, like “pricing”.</p>
        )}
      </Flyout>
    );
  }

  const groups = category ? CATEGORIES.filter((c) => c.category === category) : CATEGORIES;
  return (
    <Flyout title={category ?? "All blocks"} subtitle="Added after the selected section">
      {groups.map((group) => (
        <section key={group.category} className={styles.flyoutGroup}>
          {!category && <h3>{group.category}</h3>}
          {group.blocks.map(card)}
        </section>
      ))}
    </Flyout>
  );
}

function ReplaceFlyout() {
  const project = useProject();
  const selected = useSelectedSection();
  if (!selected?.definition) return null;
  const { section, definition } = selected;
  const options = variantsOf(section.type);

  return (
    <Flyout
      title={`Change ${definition.category.toLowerCase()}`}
      mode="replace"
      subtitle="Your content carries over. Undo with Ctrl+Z."
    >
      {options.map((def) => (
        <SwapCard key={def.variant} definition={def} section={section} theme={project.theme} />
      ))}
      {options.length < 2 && (
        <p className={styles.emptyNote}>There are no other layouts for this block yet.</p>
      )}
    </Flyout>
  );
}

function SwapCard({
  definition,
  section,
  theme,
}: {
  definition: AnyBlockDefinition;
  section: SectionInstance;
  theme: SiteTheme;
}) {
  const current = definition.variant === section.variant;
  const props = useMemo(
    () => resolveContent(definition, section.props),
    [definition, section.props],
  );
  return (
    <BlockCard
      definition={definition}
      theme={theme}
      props={props}
      active={current}
      badge={current ? "Current" : undefined}
      onClick={() =>
        !current &&
        dispatch({ type: "section.setVariant", sectionId: section.id, variant: definition.variant })
      }
    />
  );
}

function BlockCard({
  definition,
  theme,
  props,
  active,
  badge,
  onClick,
}: {
  definition: AnyBlockDefinition;
  theme: SiteTheme;
  props?: Record<string, unknown>;
  active?: boolean;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <div
      className={styles.card}
      data-active={active || undefined}
      aria-pressed={active}
      title={definition.description ?? definition.label}
      {...pressable(onClick)}
    >
      <BlockThumbnail
        definition={definition}
        theme={theme}
        props={props}
        width={THUMB_WIDTH}
        responsive
      />
      <span className={styles.cardLabel}>
        {active && <Check size={13} className={styles.cardCheck} />}
        {definition.label}
        {definition.status === "legacy" && <span className={styles.badge}>legacy</span>}
        {badge && !active && <span className={styles.cardHint}>{badge}</span>}
      </span>
    </div>
  );
}
