"use client";

import {
  fallbackValue,
  isHexColor,
  roleControls,
  type ElementProp,
  type ElementRole,
  type PaletteColors,
  type ElementStyle,
  type FontPair,
  type SlotControl,
  type SlotDef,
  type SlotValue,
} from "@/core/theme";
import { ColorInput } from "../ui/ColorInput";
import { Button, Field, ResetButton, Segmented, Slider } from "../ui/controls";
import { Select } from "../ui/Select";
import { AlignCenter, AlignLeft, AlignRight, Link2, Unlink2 } from "lucide-react";
import { useState } from "react";
import { FocalPoint } from "./FocalPoint";
import styles from "./inspector.module.css";
import { useProjectStore } from "../store/projectStore";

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
    <ResetButton className={styles.fieldAside} onClick={onReset}>
      Reset
    </ResetButton>
  ) : (
    <span className={`${styles.inherited} ${styles.fieldAside}`} title={title}>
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
  fonts,
}: {
  control: SlotControl;
  value: SlotValue;
  label: string;
  onChange: (value: SlotValue) => void;
  palette?: PaletteColors;
  property?: ElementProp;
  fonts?: FontPair;
}) {
  const families = useProjectStore((s) => s.project?.theme.brand?.families);
  const unequalCorners =
    Array.isArray(value) && value.length === 4 && value.some((corner) => corner !== value[0]);
  const [cornersIndependent, setCornersIndependent] = useState(unequalCorners);
  const showIndependentCorners = cornersIndependent || unequalCorners;

  switch (control.kind) {
    case "enum":
      const options =
        property === "font" && fonts
          ? (families
              ? [
                  { value: "heading", label: fonts.heading },
                  { value: "body", label: fonts.body },
                  ...[...new Set([...families, String(value)])]
                    .filter((name) => name !== "heading" && name !== "body")
                    .map((name) => ({ value: name, label: name })),
                ]
              : control.options
            )
              .map((option) =>
                option.value === "heading"
                  ? { ...option, label: fonts.heading }
                  : option.value === "body"
                    ? { ...option, label: fonts.body }
                    : option,
              )
              .filter(
                (option) =>
                  option.value === "heading" ||
                  option.value === "body" ||
                  (option.label !== fonts.heading && option.label !== fonts.body),
              )
          : control.options;
      return property !== "font" &&
        options.length <= SEGMENT_LIMIT &&
        options.every((o) => o.label.length <= 8) ? (
        <Segmented
          label={label}
          value={String(value)}
          options={
            property === "align"
              ? options.map((option) => ({
                  ...option,
                  label: (
                    <>
                      {option.value === "center" ? (
                        <AlignCenter size={14} aria-hidden="true" />
                      ) : option.value === "end" ? (
                        <AlignRight size={14} aria-hidden="true" />
                      ) : (
                        <AlignLeft size={14} aria-hidden="true" />
                      )}
                      {option.label}
                    </>
                  ),
                }))
              : options
          }
          onChange={onChange}
        />
      ) : (
        <Select aria-label={label} value={String(value)} options={options} onChange={onChange} />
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
      const corners = showIndependentCorners
        ? Array.isArray(value)
          ? value
          : [Number(value), Number(value), Number(value), Number(value)]
        : null;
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
          <Button
            className={styles.cornerMode}
            aria-label={corners ? "Link corner radii" : "Edit corner radii separately"}
            title={corners ? "Use one value for all corners" : "Edit each corner"}
            onClick={() => {
              setCornersIndependent(!corners);
              onChange(corners ? corners[0] : [single, single, single, single]);
            }}
          >
            {corners ? <Unlink2 size={14} /> : <Link2 size={14} />}
            <span>{corners ? "Independent" : "Linked"}</span>
          </Button>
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
  fonts,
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
  fonts?: FontPair;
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
              fonts={fonts}
              onChange={(v) => onSet(key, v)}
            />
          </Field>
        );
      })}
    </>
  );
}
