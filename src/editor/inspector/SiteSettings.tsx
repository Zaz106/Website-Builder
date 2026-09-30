"use client";

import {
  DEFAULT_CONTENT_WIDTH,
  DEFAULT_SPACING,
  ELEMENT_ROLES,
  FONTS,
  KITS,
  LAYOUT_CONTROLS,
  ROLE_ORDER,
  type ElementProp,
  type ElementRole,
  type PaletteColors,
  type SlotValue,
} from "@/core/theme";
import { useEffect, useRef, useState } from "react";
import { Moon, RotateCcw, Sun } from "lucide-react";
import { useEditorStore } from "../store/editorStore";
import { dispatch, useProject, useProjectStore } from "../store/projectStore";
import { ColorInput } from "../ui/ColorInput";
import { Button, Field, Group, Segmented, Slider, Toggle } from "../ui/controls";
import { Select, type SelectOption } from "../ui/Select";
import styles from "./inspector.module.css";
import { ElementFields, InheritAside } from "./StyleControls";

const COLOR_LABELS: Record<keyof PaletteColors, string> = {
  background: "Background",
  primary: "Headings",
  secondary: "Subheadings",
  paragraph: "Body text",
  accent: "Accent",
};

/** Per-picture choices that make no sense for every image at once */
const SITE_OMIT: readonly ElementProp[] = ["focal"];

const FONT_OPTIONS: SelectOption[] = FONTS.map((f) => ({
  value: f.name,
  label: f.name,
  style: { fontFamily: `"${f.name}", ${f.category}`, fontSize: 14 },
}));

const CONFIRM_MS = 3000;

/** Starts the whole site over; asks for a second click first, and Undo brings it back. */
function RestartButton() {
  const [confirming, setConfirming] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = () => {
    clearTimeout(timer.current);
    if (!confirming) {
      setConfirming(true);
      timer.current = window.setTimeout(() => setConfirming(false), CONFIRM_MS);
      return;
    }
    setConfirming(false);
    if (!dispatch({ type: "project.reset" })) return;
    const { setActivePage, showToast } = useEditorStore.getState();
    const home = useProjectStore.getState().project?.pages[0];
    if (home) setActivePage(home.id);
    showToast("Site restarted from scratch. Press Ctrl+Z to undo.");
  };

  return (
    <Button
      size="small"
      variant="ghost"
      icon={!confirming}
      aria-label={confirming ? "Confirm restart" : "Restart site"}
      title="Start the whole site over from the starter template"
      onClick={onClick}
    >
      <RotateCcw size={16} aria-hidden="true" />
      {confirming && "Confirm restart"}
    </Button>
  );
}

/** Shown when nothing is selected: the site-wide design system. */
export function SiteSettings() {
  const { theme } = useProject();
  const palette = theme.palettes[theme.mode];

  const setStyle = (role: ElementRole, key: ElementProp, value: SlotValue | null) =>
    dispatch(
      { type: "theme.update", patch: { styles: { [role]: { [key]: value } } } },
      { coalesceKey: value === null ? undefined : `theme:style:${role}:${key}` },
    );
  const setLayout = (key: "width" | "spacing", value: number | null) =>
    dispatch(
      { type: "theme.update", patch: { layout: { [key]: value } } },
      { coalesceKey: value === null ? undefined : `theme:layout:${key}` },
    );

  return (
    <div className={styles.inspector}>
      <div className={`${styles.header} ${styles.inspectorHeader}`}>
        <div className={styles.headerRow}>
          <span className={styles.title}>Site styles</span>
          <RestartButton />
        </div>
      </div>

      <div className={styles.body}>
        <Group title="Style kit">
          <div className={styles.presets}>
            {KITS.map((kit) => {
              const p = kit.palettes[theme.mode];
              return (
                <button
                  key={kit.name}
                  type="button"
                  className={styles.preset}
                  data-active={theme.kit === kit.name || undefined}
                  onClick={() => dispatch({ type: "theme.applyKit", name: kit.name })}
                >
                  <span className={styles.presetSwatches}>
                    {[p.background, p.primary, p.secondary, p.accent].map((c, i) => (
                      <span key={i} style={{ background: c }} />
                    ))}
                  </span>
                  <span style={{ fontFamily: `"${kit.fonts.heading}"` }}>{kit.name}</span>
                </button>
              );
            })}
          </div>
        </Group>

        <Group title="Colours">
          <Segmented
            label="Site colour mode"
            value={theme.mode}
            onChange={(mode) => dispatch({ type: "theme.setMode", mode })}
            options={[
              {
                value: "light",
                label: (
                  <>
                    <Sun size={14} aria-hidden="true" /> Light
                  </>
                ),
              },
              {
                value: "dark",
                label: (
                  <>
                    <Moon size={14} aria-hidden="true" /> Dark
                  </>
                ),
              },
            ]}
          />
          {(Object.keys(COLOR_LABELS) as (keyof PaletteColors)[]).map((key) => (
            <Field key={key} label={COLOR_LABELS[key]}>
              <ColorInput
                label={COLOR_LABELS[key]}
                value={palette[key]}
                onChange={(hex) =>
                  dispatch(
                    { type: "theme.update", patch: { colors: { [key]: hex } } },
                    { coalesceKey: `theme:color:${theme.mode}:${key}` },
                  )
                }
              />
            </Field>
          ))}
        </Group>

        <Group title="Fonts">
          <Field label="Headings">
            <Select
              aria-label="Heading font"
              value={theme.fonts.heading}
              options={FONT_OPTIONS}
              onChange={(heading) =>
                dispatch({ type: "theme.update", patch: { fonts: { heading } } })
              }
            />
          </Field>
          <Field label="Body">
            <Select
              aria-label="Body font"
              value={theme.fonts.body}
              options={FONT_OPTIONS}
              onChange={(body) => dispatch({ type: "theme.update", patch: { fonts: { body } } })}
            />
          </Field>
        </Group>

        <Group title="Layout">
          <Field
            label="Content width"
            aside={
              <InheritAside
                isSet={theme.layout.width !== undefined}
                from="Auto"
                onReset={() => setLayout("width", null)}
              />
            }
          >
            <Slider
              label="Content width"
              value={theme.layout.width ?? DEFAULT_CONTENT_WIDTH}
              min={LAYOUT_CONTROLS.width.min}
              max={LAYOUT_CONTROLS.width.max}
              step={LAYOUT_CONTROLS.width.step}
              unit="px"
              onChange={(v) => setLayout("width", v)}
            />
          </Field>
          <Field
            label="Section spacing"
            aside={
              <InheritAside
                isSet={theme.layout.spacing !== undefined}
                from="Auto"
                title="Uses each block's own spacing"
                onReset={() => setLayout("spacing", null)}
              />
            }
          >
            <Slider
              label="Section spacing"
              value={theme.layout.spacing ?? DEFAULT_SPACING}
              min={LAYOUT_CONTROLS.spacing.min}
              max={LAYOUT_CONTROLS.spacing.max}
              step={LAYOUT_CONTROLS.spacing.step}
              unit="px"
              onChange={(v) => setLayout("spacing", v)}
            />
          </Field>
        </Group>

        {ROLE_ORDER.map((role) => {
          const stored = theme.styles[role];
          const count = Object.keys(stored ?? {}).length;
          return (
            <Group
              key={role}
              title={ELEMENT_ROLES[role].plural}
              collapsible
              defaultOpen={false}
              aside={
                count > 0 && (
                  <button
                    type="button"
                    className={styles.reset}
                    onClick={() =>
                      dispatch({
                        type: "theme.update",
                        patch: {
                          styles: {
                            [role]: Object.fromEntries(
                              Object.keys(stored ?? {}).map((k) => [k, null]),
                            ),
                          },
                        },
                      })
                    }
                  >
                    Reset
                  </button>
                )
              }
            >
              <ElementFields
                role={role}
                stored={stored}
                palette={palette}
                fonts={theme.fonts}
                omit={SITE_OMIT}
                onSet={(key, value) => setStyle(role, key, value)}
                onReset={(key) => setStyle(role, key, null)}
              />
            </Group>
          );
        })}
        <Group title="Visibility">
          <div className={styles.toggleRow}>
            <span>Eyebrow labels</span>
            <Toggle
              label="Eyebrow labels"
              checked={theme.showBadge}
              onChange={(showBadge) => dispatch({ type: "theme.update", patch: { showBadge } })}
            />
          </div>
        </Group>
      </div>
    </div>
  );
}
