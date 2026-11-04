"use client";

import { assetIdOf, assetRef, type ImageField, type ImageValue } from "@/core/blocks";
import type { Command } from "@/core/commands";
import { useProjectStore } from "../store/projectStore";
import { Button, Field, TextInput } from "../ui/controls";
import { ImageUpload, useImagePreview } from "./ImageUpload";
import styles from "./inspector.module.css";
import { Select } from "../ui/Select";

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
  const assets = useProjectStore((s) => s.project?.assets);

  return (
    <Field
      label={field.label}
      help={field.help ?? "PNG, JPEG, WebP, GIF or SVG, up to 10 MB."}
      aside={
        value.src && (
          <Button size="small" variant="danger" onClick={() => onChange({ ...value, src: "" })}>
            Remove
          </Button>
        )
      }
    >
      <div className={styles.stack}>
        <Select
          aria-label={`${field.label} from Library`}
          value={assetId ?? ""}
          options={[
            { value: "", label: "Choose a Library image" },
            ...Object.values(assets ?? {})
              .filter((a) => a.type === "image")
              .map((a) => ({ value: a.id, label: a.filename })),
          ]}
          onChange={(id) => {
            if (id) onChange({ ...value, src: assetRef(id) });
          }}
        />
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
