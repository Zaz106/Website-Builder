"use client";

import { assetRef } from "@/core/blocks";
import type { Command } from "@/core/commands";
import {
  DEFAULT_OVERLAY_COLOR,
  GRADIENTS,
  MAX_BLUR,
  MAX_OVERLAY,
  type SectionBackground,
} from "@/core/theme";
import { ColorInput } from "../ui/ColorInput";
import { Field, Group, Segmented, Slider } from "../ui/controls";
import { Select } from "../ui/Select";
import { FocalPoint } from "./FocalPoint";
import { ImageUpload, useImagePreview } from "./ImageUpload";
import styles from "./inspector.module.css";

const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** A section's background: a colour, an optional image (with overlay and blur) and a gradient. */
export function BackgroundControls({
  value,
  siteColor,
  onChange,
}: {
  value: SectionBackground | undefined;
  /** The site background, shown when the section doesn't set its own */
  siteColor: string;
  onChange: (next: SectionBackground, before?: Command[], coalesceKey?: string) => void;
}) {
  const bg = value ?? {};
  const preview = useImagePreview(bg.image);
  const set = (patch: Partial<SectionBackground>, coalesceKey?: string, before?: Command[]) => {
    const next: SectionBackground = { ...bg, ...patch };
    for (const key of Object.keys(next) as (keyof SectionBackground)[])
      if (next[key] === undefined) delete next[key];
    onChange(next, before, coalesceKey);
  };

  return (
    <Group
      title="Background"
      aside={
        Object.keys(bg).length > 0 && (
          <button type="button" className={styles.reset} onClick={() => onChange({})}>
            Reset
          </button>
        )
      }
    >
      <Field label="Colour">
        <div className={styles.stack}>
          <Segmented
            label="Background colour"
            value={bg.color ? "custom" : "site"}
            options={[
              { value: "site", label: "Site" },
              { value: "custom", label: "Custom" },
            ]}
            onChange={(v) => set({ color: v === "custom" ? siteColor : undefined })}
          />
          {bg.color && (
            <ColorInput
              label="Background colour"
              value={bg.color}
              onChange={(color) => set({ color }, "bg:color")}
            />
          )}
        </div>
      </Field>
      <Field
        label="Image"
        aside={
          bg.image && (
            <button
              type="button"
              className={styles.reset}
              onClick={() =>
                set({ image: undefined, focalX: undefined, focalY: undefined, overlay: undefined, overlayColor: undefined, blur: undefined })
              }
            >
              Remove
            </button>
          )
        }
      >
        <ImageUpload
          preview={preview}
          onUpload={(asset) => set({ image: assetRef(asset.id) }, undefined, [{ type: "asset.add", asset }])}
        />
      </Field>
      {bg.image && (
        <>
          <Field label="Focal point" help="The part of the image that stays in view.">
            <FocalPoint
              label="Focal point"
              src={preview}
              value={[bg.focalX ?? 50, bg.focalY ?? 50]}
              onChange={([focalX, focalY]) => set({ focalX, focalY }, "bg:focal")}
            />
          </Field>
          <Field label="Overlay">
            <div className={styles.stack}>
              <Slider
                label="Overlay"
                value={bg.overlay ?? 0}
                min={0}
                max={MAX_OVERLAY}
                step={5}
                unit="%"
                onChange={(overlay) => set({ overlay: overlay || undefined }, "bg:overlay")}
              />
              {Boolean(bg.overlay) && (
                <ColorInput
                  label="Overlay colour"
                  value={bg.overlayColor ?? DEFAULT_OVERLAY_COLOR}
                  onChange={(overlayColor) => set({ overlayColor }, "bg:overlayColor")}
                />
              )}
            </div>
          </Field>
          <Field label="Blur">
            <Slider
              label="Blur"
              value={bg.blur ?? 0}
              min={0}
              max={MAX_BLUR}
              unit="px"
              onChange={(blur) => set({ blur: blur || undefined }, "bg:blur")}
            />
          </Field>
        </>
      )}
      <Field label="Gradient">
        <Select
          aria-label="Gradient"
          value={bg.gradient ?? "none"}
          options={GRADIENTS.map((g) => ({ value: g, label: label(g) }))}
          onChange={(gradient) => set({ gradient: gradient === "none" ? undefined : gradient })}
        />
      </Field>
      {bg.gradient && bg.gradient !== "none" && (
        <Field label="Gradient angle">
          <Slider
            label="Gradient angle"
            value={bg.gradientAngle ?? 180}
            min={0}
            max={360}
            step={15}
            unit="°"
            onChange={(gradientAngle) => set({ gradientAngle }, "bg:angle")}
          />
        </Field>
      )}
    </Group>
  );
}
