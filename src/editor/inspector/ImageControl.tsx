"use client";

import { assetIdOf, assetRef, type ImageField, type ImageValue } from "@/core/blocks";
import type { Command } from "@/core/commands";
import { useProjectStore } from "../store/projectStore";
import { Field, TextInput } from "../ui/controls";
import { ImageUpload, useImagePreview } from "./ImageUpload";
import styles from "./inspector.module.css";

/** Image field: upload from the computer (click or drop on the preview) or paste a URL. */
export function ImageControl({
  field,
  value,
  onChange,
}: {
  field: ImageField;
  value: ImageValue;
  onChange: (value: ImageValue, before?: Command[]) => void;
}) {
  const assetId = assetIdOf(value.src);
  const asset = useProjectStore((s) => (assetId ? s.project?.assets[assetId] : undefined));
  const preview = useImagePreview(value.src);

  return (
    <Field
      label={field.label}
      help={field.help ?? "PNG, JPEG, WebP, GIF or SVG, up to 10 MB."}
      aside={
        value.src && (
          <button
            type="button"
            className={styles.reset}
            onClick={() => onChange({ ...value, src: "" })}
          >
            Remove
          </button>
        )
      }
    >
      <div className={styles.stack}>
        <ImageUpload
          preview={preview}
          onUpload={(uploaded) =>
            onChange({ ...value, src: assetRef(uploaded.id) }, [
              { type: "asset.add", asset: uploaded },
            ])
          }
        />
        <TextInput
          aria-label={`${field.label} URL`}
          placeholder={
            assetId ? `Uploaded · ${asset?.filename ?? "image"}` : "or paste an image URL"
          }
          value={assetId ? "" : value.src}
          onChange={(e) => onChange({ ...value, src: e.target.value })}
        />
        <TextInput
          aria-label={`${field.label} description`}
          placeholder="Describe the image (alt text)"
          value={value.alt}
          onChange={(e) => onChange({ ...value, alt: e.target.value })}
        />
      </div>
    </Field>
  );
}
