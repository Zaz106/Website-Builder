"use client";

import {
  fallbackValue,
  isHexColor,
  roleControls,
  type ElementProp,
  type ElementRole,
  type PaletteColors,
  type ElementStyle,
  type SlotControl,
  type SlotDef,
  type SlotValue,
} from "@/core/theme";
import { ColorInput } from "../ui/ColorInput";
import { Field, Segmented, Slider } from "../ui/controls";
import { Select } from "../ui/Select";
import { FocalPoint } from "./FocalPoint";
import styles from "./inspector.module.css";

/** A reset link when the value is set here, otherwise where the shown value comes from. */
export function InheritAside({
  isSet,
  from,
  title,
  onReset,
}: {
  isSet: boolean;
  from: string;
  title?: string;
  onReset: () => void;
}) {
  return isSet ? (
    <button type="button" className={styles.reset} onClick={onReset}>
      Reset
    </button>
  ) : (
    <span className={styles.inherited} title={title}>
      {from}
    </span>
  );
}

const SEGMENT_LIMIT = 5;

/** The input for any bounded style control: enum, number, colour, corners or focal point. */
export function ControlInput({
  control,
  value,
  label,
  onChange,
  palette,
  property,
}: {
  control: SlotControl;
  value: SlotValue;
  label: string;
  onChange: (value: SlotValue) => void;
  palette?: PaletteColors;
  property?: ElementProp;
}) {
  switch (control.kind) {
    case "enum":
      return control.options.length <= SEGMENT_LIMIT &&
        control.options.every((o) => o.label.length <= 8) ? (
        <Segmented
          label={label}
          value={String(value)}
          options={control.options}
          onChange={onChange}
        />
      ) : (
        <Select
          aria-label={label}
          value={String(value)}
          options={control.options}
          onChange={onChange}
        />
      );
    case "number":
      return (
        <Slider
          label={label}
          value={Number(value)}
          min={control.min}
          max={control.max}
          step={control.step}
          unit={control.unit}
          onChange={onChange}
        />
      );
    case "color": {
      const custom = typeof value === "string" && isHexColor(value);
      const named = String(value);
      const resolved = custom
        ? named
        : named === "primary" ||
            named === "secondary" ||
            named === "paragraph" ||
            named === "accent" ||
            named === "background"
          ? palette?.[named]
          : named === "surface"
            ? palette?.background
            : named === "border" || named === "muted"
              ? palette?.paragraph
              : palette?.primary;
      if (property !== "fill" && resolved)
        return <ColorInput label={label} value={resolved} onChange={onChange} />;
      return (
        <div className={styles.stack}>
          <Select
            aria-label={label}
            value={custom ? "custom" : String(value)}
            options={[...control.options, { value: "custom", label: "Custom colour" }]}
            onChange={(v) => onChange(v === "custom" ? "#777777" : v)}
          />
          {custom && <ColorInput label={label} value={String(value)} onChange={onChange} />}
        </div>
      );
    }
    case "corners": {
      const corners = Array.isArray(value) ? value : null;
      const single = corners ? corners[0] : Number(value);
      return (
        <div className={styles.stack}>
          {corners ? (
            <div className={styles.cornerGrid}>
              {["Top left", "Top right", "Bottom right", "Bottom left"].map((corner, i) => (
                <Slider
                  key={corner}
                  label={`${label}: ${corner}`}
                  value={corners[i]}
                  min={control.min}
                  max={control.max}
                  step={control.step}
                  unit={control.unit}
                  onChange={(n) => onChange(corners.map((c, j) => (j === i ? n : c)))}
                />
              ))}
            </div>
          ) : (
            <Slider
              label={label}
              value={single}
              min={control.min}
              max={control.max}
              step={control.step}
              unit={control.unit}
              onChange={onChange}
            />
          )}
          <button
            type="button"
            className={styles.reset}
            onClick={() => onChange(corners ? corners[0] : [single, single, single, single])}
          >
            {corners ? "Same for all corners" : "Set each corner"}
          </button>
        </div>
      );
    }
    case "point": {
      const [x, y] = Array.isArray(value) && value.length === 2 ? value : [50, 50];
      return <FocalPoint label={label} value={[x, y]} onChange={onChange} />;
    }
  }
}

/**
 * Every control an element offers. Each shows the value set at this level, else the inherited
 * one (`inherited`), else the block's typical design, labelled so it's clear what applies.
 */
export function ElementFields({
  role,
  def,
  stored,
  inherited,
  inheritedLabel = "Site",
  omit,
  palette,
  onSet,
  onReset,
}: {
  role: ElementRole;
  def?: SlotDef;
  stored: ElementStyle | undefined;
  inherited?: ElementStyle;
  inheritedLabel?: string;
  omit?: readonly ElementProp[];
  palette?: PaletteColors;
  onSet: (key: ElementProp, value: SlotValue) => void;
  onReset: (key: ElementProp) => void;
}) {
  const controls = roleControls(role, def).filter((c) => !omit?.includes(c.key));
  return (
    <>
      {controls.map(({ key, label, control }) => {
        const own = stored?.[key];
        const parent = inherited?.[key];
        return (
          <Field
            key={key}
            label={label}
            aside={
              <InheritAside
                isSet={own !== undefined}
                from={parent !== undefined ? inheritedLabel : "Auto"}
                title={parent !== undefined ? undefined : "Uses the block's own design"}
                onReset={() => onReset(key)}
              />
            }
          >
            <ControlInput
              control={control}
              value={own ?? parent ?? fallbackValue(role, key, def)}
              label={label}
              palette={palette}
              property={key}
              onChange={(v) => onSet(key, v)}
            />
          </Field>
        );
      })}
    </>
  );
}
