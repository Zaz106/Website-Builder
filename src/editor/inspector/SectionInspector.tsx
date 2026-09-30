"use client";

import {
  resolveContent,
  type AnyBlockDefinition,
  type FieldDef,
  type FieldMap,
} from "@/core/blocks";
import type { Command } from "@/core/commands";
import type { SectionInstance, SharedSection } from "@/core/project";
import {
  DEFAULT_CONTENT_WIDTH,
  DEFAULT_SPACING,
  LAYOUT_CONTROLS,
  siteStyleFor,
  type ElementStyle,
  type SectionLayout,
  type SectionOverrides,
  type SiteTheme,
  type SlotDef,
} from "@/core/theme";
import { Eye, EyeOff, Link2, Pencil, Replace, RotateCcw, Trash2, Unlink } from "lucide-react";
import { useMemo } from "react";
import { ElementContent } from "./ElementContent";
import { BlockThumbnail } from "../panels/BlockThumbnail";
import { variantsOf } from "../panels/catalog";
import { useEditorStore, type InspectorTab } from "../store/editorStore";
import { dispatch, useProject } from "../store/projectStore";
import { Button, Field, Group, Segmented, Slider, Toggle } from "../ui/controls";
import { pressable } from "../ui/pressable";
import { Select } from "../ui/Select";
import { useDraft } from "../ui/useDraft";
import { BackgroundControls } from "./BackgroundControls";
import { FieldControl } from "./FieldControl";
import styles from "./inspector.module.css";
import { ElementFields, InheritAside } from "./StyleControls";

const THUMB_WIDTH = 270;

type Props = {
  /** The page's instance: id, layer name, visibility */
  section: SectionInstance;
  /** What it renders: the shared source's content for a shared instance */
  content: SectionInstance;
  shared?: SharedSection;
  slot?: string;
  definition: AnyBlockDefinition | undefined;
};

export function SectionInspector({ section, content, shared, slot, definition }: Props) {
  const project = useProject();
  const tab = useEditorStore((s) => s.inspectorTab);

  if (!definition) {
    return (
      <div className={styles.inspector}>
        <div className={styles.body}>
          <Group title="Missing block">
            <p className={styles.note}>
              “{content.variant}” isn’t in the block registry any more. Its content is kept, but it
              can’t be edited or exported until the block is restored.
            </p>
            <Button variant="danger" onClick={() => removeSection(section.id)}>
              <Trash2 size={14} /> Remove section
            </Button>
          </Group>
        </div>
      </div>
    );
  }

  const fields = Object.entries(definition.fields as FieldMap);
  const visibilityKeys = new Set(
    Object.values(definition.design?.slots ?? {})
      .map((slot) => slot.visibility)
      .filter(Boolean),
  );
  const designFields = fields.filter(([key, f]) => f.tab === "design" && !visibilityKeys.has(key));
  const contentFields = fields.filter(([key, f]) => f.tab !== "design" && !visibilityKeys.has(key));
  const element = slot ? definition.design?.slots?.[slot] : undefined;

  return (
    <div className={styles.inspector}>
      <div className={styles.header}>
        <div className={styles.inspectorHeader}>
          <div className={styles.scopeTitle}>
            <LayerName section={section} fallback={definition.label} compact={!!element} />
            {element && (
              <>
                <span className={styles.scopeDivider} aria-hidden="true">
                  |
                </span>
                <span
                  className={styles.elementTitle}
                  title={element.repeats ? "Style applies to all items" : undefined}
                >
                  {element.label}
                </span>
              </>
            )}
          </div>
          <span className={styles.subtle}>
            {shared
              ? `Shared · ${shared.name} · edits affect ${project.pages.filter((page) => page.sections.some((item) => item.sharedId === shared.id)).length} pages`
              : `${definition.category} · ${definition.label}`}
          </span>
        </div>
        <div className={styles.tabs}>
          <Segmented<InspectorTab>
            label="Inspector tab"
            value={tab}
            onChange={useEditorStore.getState().setInspectorTab}
            options={[
              { value: "design", label: "Design" },
              { value: "content", label: "Content" },
            ]}
          />
        </div>
      </div>
      <div className={styles.body}>
        {element ? (
          <>
            {tab === "content" && (
              <ElementContent section={content} definition={definition} slot={element} />
            )}
            {tab === "design" && (
              <ElementPanel
                sectionId={section.id}
                name={slot!}
                def={element}
                style={content.overrides?.slots?.[slot!] ?? {}}
                site={siteStyleFor(element, project.theme.styles)}
                palette={project.theme.palettes[project.theme.mode]}
                fonts={project.theme.fonts}
                onChange={(style, coalesceKey) =>
                  dispatch(
                    {
                      type: "section.setOverrides",
                      sectionId: section.id,
                      overrides: {
                        ...content.overrides,
                        slots: { ...content.overrides?.slots, [slot!]: style },
                      },
                    },
                    { coalesceKey },
                  )
                }
              />
            )}
            {tab === "design" && element.visibility && (
              <Group title="Visibility">
                <Toggle
                  label={`Show ${element.label}`}
                  checked={resolveContent(definition, content.props)[element.visibility] !== false}
                  onChange={(visible) =>
                    dispatch({
                      type: "section.updateProps",
                      sectionId: section.id,
                      props: { [element.visibility!]: visible },
                    })
                  }
                />
              </Group>
            )}
          </>
        ) : tab === "design" ? (
          <DesignTab
            section={section}
            content={content}
            shared={shared}
            slot={slot}
            definition={definition}
            fields={designFields}
            theme={project.theme}
          />
        ) : (
          <Group>
            <FieldList
              section={section}
              content={content}
              definition={definition}
              fields={contentFields}
            />
            {contentFields.length === 0 && (
              <p className={styles.note}>This block has no content.</p>
            )}
          </Group>
        )}
      </div>
    </div>
  );
}

function removeSection(sectionId: string) {
  if (dispatch({ type: "section.remove", sectionId })) useEditorStore.getState().select(null);
}

/** Rename a section's layer. Live-updates (coalesced) so typing isn't lost on blur races. */
function LayerName({
  section,
  fallback,
  compact,
}: {
  section: SectionInstance;
  fallback: string;
  compact?: boolean;
}) {
  const current = section.name ?? fallback;
  const [draft, setDraft] = useDraft(current);

  const save = (raw: string) => {
    const next = raw.trim();
    const stored = next && next !== fallback ? next : "";
    const existing = section.name ?? "";
    if (stored === existing) return;
    dispatch(
      { type: "section.update", sectionId: section.id, name: stored },
      { coalesceKey: `${section.id}:name` },
    );
  };

  return (
    <label
      className={`${styles.layerName} ${compact ? styles.layerNameCompact : ""}`}
      title="Rename layer"
      data-editor-field
    >
      <input
        value={draft}
        aria-label="Layer name"
        spellCheck={false}
        onPointerDown={(e) => e.stopPropagation()}
        onChange={(e) => {
          setDraft(e.target.value);
          save(e.target.value);
        }}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => {
          if (!draft.trim()) setDraft(fallback);
          save(draft);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(current);
            e.currentTarget.blur();
          }
        }}
      />
      <Pencil size={12} aria-hidden="true" />
    </label>
  );
}

function FieldList({
  section,
  content,
  definition,
  fields,
}: {
  section: SectionInstance;
  content: SectionInstance;
  definition: AnyBlockDefinition;
  fields: [string, FieldDef][];
}) {
  const values = resolveContent(definition, content.props);
  return (
    <>
      {fields.map(([key, field]) => (
        <FieldControl
          key={`${section.id}:${key}`}
          field={field}
          value={values[key]}
          onChange={(value, before = []) =>
            dispatch(
              [
                ...before,
                { type: "section.updateProps", sectionId: section.id, props: { [key]: value } },
              ],
              { coalesceKey: `${section.id}:${key}` },
            )
          }
        />
      ))}
    </>
  );
}

/** The block's current layout; opens the swap flyout, which previews this section's content. */
function LayoutCard({
  content,
  definition,
}: {
  content: SectionInstance;
  definition: AnyBlockDefinition;
}) {
  const project = useProject();
  const count = variantsOf(content.type).length;
  const props = useMemo(
    () => resolveContent(definition, content.props),
    [definition, content.props],
  );
  const swapping = useEditorStore((s) => s.blockPicker?.mode === "replace");
  const openReplace = () => useEditorStore.getState().openReplace();

  return (
    <div className={styles.layoutCard}>
      <div
        className={styles.layoutPreview}
        data-active={swapping || undefined}
        aria-label={`Change to a different ${definition.category} block`}
        {...pressable(openReplace, count < 2)}
      >
        <BlockThumbnail
          definition={definition}
          theme={project.theme}
          props={props}
          overrides={content.overrides}
          width={THUMB_WIDTH}
        />
      </div>
      <div className={styles.layoutMeta}>
        <span>
          <strong>{definition.label}</strong>
          {count > 1 && <span className={styles.subtle}>{count} variants</span>}
        </span>
        {count > 1 && (
          <Button size="small" active={swapping} onClick={openReplace}>
            <Replace size={12} /> Change
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * The declared elements the section actually renders right now, read from the canvas, so a
 * hero without a subheading doesn't offer one. Null while the section isn't on screen.
 */
function DesignTab({
  section,
  content,
  shared,
  slot,
  definition,
  fields,
  theme,
}: {
  section: SectionInstance;
  content: SectionInstance;
  shared?: SharedSection;
  slot?: string;
  definition: AnyBlockDefinition;
  fields: [string, FieldDef][];
  theme: SiteTheme;
}) {
  const overrides: SectionOverrides = content.overrides ?? {};
  const root = definition.design?.root ?? {};
  const declared = definition.design?.slots ?? {};
  const elements = Object.entries(declared);

  const setOverrides = (next: SectionOverrides, coalesceKey?: string, before: Command[] = []) =>
    dispatch(
      [...before, { type: "section.setOverrides", sectionId: section.id, overrides: next }],
      { coalesceKey },
    );

  const setElement = (name: string, style: ElementStyle, coalesceKey?: string) => {
    const next = { ...overrides.slots, [name]: style };
    if (!Object.keys(style).length) delete next[name];
    setOverrides({ ...overrides, slots: next }, coalesceKey);
  };

  return (
    <>
      {slot && declared[slot] && (
        <ElementPanel
          sectionId={section.id}
          name={slot}
          def={declared[slot]}
          style={overrides.slots?.[slot] ?? {}}
          site={siteStyleFor(declared[slot], theme.styles)}
          palette={theme.palettes[theme.mode]}
          fonts={theme.fonts}
          onChange={(style, coalesceKey) => setElement(slot, style, coalesceKey)}
        />
      )}
      <Group title="Block">
        <LayoutCard content={content} definition={definition} />
        <FieldList section={section} content={content} definition={definition} fields={fields} />
        <div className={styles.buttonRow}>
          {shared ? (
            <Button
              size="small"
              title="Make this page's copy independent again"
              onClick={() => dispatch({ type: "shared.detach", sectionId: section.id })}
            >
              <Unlink size={12} /> Detach
            </Button>
          ) : (
            <Button
              size="small"
              title="Use this section on other pages; edits apply everywhere"
              onClick={() => dispatch({ type: "shared.create", sectionId: section.id })}
            >
              <Link2 size={12} /> Make shared
            </Button>
          )}
        </div>
      </Group>
      {elements.length > 0 && (
        <ElementList
          sectionId={section.id}
          elements={elements}
          active={slot}
          styled={overrides.slots ?? {}}
          values={resolveContent(definition, content.props)}
        />
      )}
      {definition.states && <StatesGroup sectionId={section.id} definition={definition} />}
      {root.background !== false && (
        <BackgroundControls
          value={overrides.background}
          siteColor={theme.palettes[theme.mode].background}
          onChange={(background, before, coalesceKey) =>
            setOverrides(
              { ...overrides, background },
              coalesceKey && `${section.id}:${coalesceKey}`,
              before,
            )
          }
        />
      )}
      {(root.width !== false || root.spacing !== false) && (
        <LayoutGroup
          sectionId={section.id}
          value={overrides.layout ?? {}}
          site={theme.layout}
          width={root.width !== false}
          spacing={root.spacing !== false}
          onChange={(layout, coalesceKey) => {
            const next: SectionOverrides = { ...overrides, layout };
            if (!Object.keys(layout).length) delete next.layout;
            setOverrides(next, coalesceKey);
          }}
        />
      )}
      {Object.keys(overrides).length > 0 && (
        <Group>
          <Button size="small" onClick={() => setOverrides({})}>
            <RotateCcw size={12} /> Reset all design changes
          </Button>
        </Group>
      )}

      <Group>
        <Button variant="danger" onClick={() => removeSection(section.id)}>
          <Trash2 size={14} /> Delete {section.name ?? definition.label}
        </Button>
      </Group>
      <Group title="Visibility">
        <div className={styles.toggleRow}>
          <span>Show on page</span>
          <Toggle
            label="Show on page"
            checked={!section.hidden}
            onChange={(visible) =>
              dispatch({ type: "section.update", sectionId: section.id, hidden: !visible })
            }
          />
        </div>
      </Group>
    </>
  );
}

/** The block's elements. Pick one here or click it on the canvas to style it. */
function ElementList({
  sectionId,
  elements,
  active,
  styled,
  values,
}: {
  sectionId: string;
  elements: [string, SlotDef][];
  active?: string;
  styled: Record<string, ElementStyle>;
  values: Record<string, unknown>;
}) {
  const select = useEditorStore((s) => s.select);
  return (
    <Group title="Elements">
      <div className={styles.slotList}>
        {elements.map(([name, def]) => {
          const visible = !def.visibility || values[def.visibility] !== false;
          return (
            <div key={name} className={styles.slotItem} data-active={active === name || undefined}>
              <button
                type="button"
                className={styles.slotItemMain}
                onClick={() =>
                  select({
                    kind: "section",
                    id: sectionId,
                    slot: active === name ? undefined : name,
                  })
                }
              >
                <span>
                  {def.label}
                  {def.repeats ? " (each)" : ""}
                </span>
                {styled[name] && <span className={styles.slotDot} title="Styled in this section" />}
              </button>
              {def.visibility && (
                <button
                  type="button"
                  className={styles.slotVisibility}
                  aria-label={`${visible ? "Hide" : "Show"} ${def.label}`}
                  title={`${visible ? "Hide" : "Show"} ${def.label}`}
                  onClick={() =>
                    dispatch({
                      type: "section.updateProps",
                      sectionId,
                      props: { [def.visibility!]: !visible },
                    })
                  }
                >
                  {visible ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Group>
  );
}

function ElementPanel({
  sectionId,
  name,
  def,
  style,
  site,
  palette,
  fonts,
  onChange,
}: {
  sectionId: string;
  name: string;
  def: SlotDef;
  style: ElementStyle;
  site: ElementStyle | undefined;
  palette: SiteTheme["palettes"][SiteTheme["mode"]];
  fonts: SiteTheme["fonts"];
  onChange: (style: ElementStyle, coalesceKey?: string) => void;
}) {
  return (
    <Group title={def.label}>
      <ElementFields
        role={def.role}
        def={def}
        stored={style}
        inherited={site}
        palette={palette}
        fonts={fonts}
        onSet={(key, value) =>
          onChange({ ...style, [key]: value }, `${sectionId}:slot:${name}:${key}`)
        }
        onReset={(key) => {
          const next = { ...style };
          delete next[key];
          onChange(next);
        }}
      />
      {Object.keys(style).length > 0 && (
        <Button size="small" onClick={() => onChange({})}>
          <RotateCcw size={12} /> Reset {def.label.toLowerCase()}
        </Button>
      )}
    </Group>
  );
}

/** Content width and the space above and below, falling back to the site's layout. */
function LayoutGroup({
  sectionId,
  value,
  site,
  width,
  spacing,
  onChange,
}: {
  sectionId: string;
  value: SectionLayout;
  site: SiteTheme["layout"];
  width: boolean;
  spacing: boolean;
  onChange: (layout: SectionLayout, coalesceKey?: string) => void;
}) {
  const rows: { key: keyof SectionLayout; label: string; inherited?: number; fallback: number }[] =
    [];
  if (width)
    rows.push({
      key: "width",
      label: "Content width",
      inherited: site.width,
      fallback: DEFAULT_CONTENT_WIDTH,
    });
  if (spacing) {
    rows.push({
      key: "spaceTop",
      label: "Space above",
      inherited: site.spacing,
      fallback: DEFAULT_SPACING,
    });
    rows.push({
      key: "spaceBottom",
      label: "Space below",
      inherited: site.spacing,
      fallback: DEFAULT_SPACING,
    });
  }
  return (
    <Group title="Layout">
      {rows.map(({ key, label, inherited, fallback }) => {
        const control = key === "width" ? LAYOUT_CONTROLS.width : LAYOUT_CONTROLS.spacing;
        return (
          <Field
            key={key}
            label={label}
            aside={
              <InheritAside
                isSet={value[key] !== undefined}
                from={inherited !== undefined ? "Site" : "Auto"}
                onReset={() => {
                  const next = { ...value };
                  delete next[key];
                  onChange(next);
                }}
              />
            }
          >
            <Slider
              label={label}
              value={value[key] ?? inherited ?? fallback}
              min={control.min}
              max={control.max}
              step={control.step}
              unit="px"
              onChange={(v) => onChange({ ...value, [key]: v }, `${sectionId}:layout:${key}`)}
            />
          </Field>
        );
      })}
    </Group>
  );
}

/** Force a block's hidden states (an open menu, an expanded answer) so they can be designed. */
function StatesGroup({
  sectionId,
  definition,
}: {
  sectionId: string;
  definition: AnyBlockDefinition;
}) {
  const forced = useEditorStore((s) => s.previewStates[sectionId]);
  const setPreviewState = useEditorStore((s) => s.setPreviewState);
  const interact = useEditorStore((s) => s.interact);
  return (
    <Group title="States">
      {Object.entries(definition.states ?? {}).map(([key, state]) => {
        const options = [{ value: "auto", label: "Live" }, ...state.options];
        const value = forced?.[key] ?? "auto";
        const onChange = (v: string) =>
          setPreviewState(sectionId, key, v === "auto" ? undefined : v);
        return (
          <Field key={key} label={state.label}>
            {options.length > 5 ? (
              <Select
                aria-label={state.label}
                value={value}
                options={options}
                onChange={onChange}
              />
            ) : (
              <Segmented label={state.label} value={value} options={options} onChange={onChange} />
            )}
          </Field>
        );
      })}
      <div className={styles.toggleRow}>
        <span>Interact mode</span>
        <Toggle
          label="Interact mode"
          checked={interact}
          onChange={(on) => useEditorStore.getState().setInteract(on)}
        />
      </div>
    </Group>
  );
}
