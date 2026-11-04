"use client";

import { assetIdOf, isSafeImageSrc } from "@/core/blocks";
import type { Asset } from "@/core/project";
import { ImagePlus, Loader2, Upload } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { importImage, UPLOAD_ACCEPT, UploadError } from "../assets/importImage";
import { useEditorStore } from "../store/editorStore";
import { useProjectStore } from "../store/projectStore";
import styles from "./inspector.module.css";

/** What an image value shows in the editor: the uploaded asset's data, or a safe URL. */
export function useImagePreview(src: string | undefined): string {
  const assetId = src ? assetIdOf(src) : null;
  const asset = useProjectStore((s) => (assetId ? s.project?.assets[assetId] : undefined));
  if (assetId) return asset?.type === "image" ? asset.src : "";
  return src && isSafeImageSrc(src) ? src : "";
}

/**
 * The upload area: an empty placeholder with the upload action in the middle, or the image
 * itself, which replaces on click or drop.
 */
export function ImageUpload({
  preview,
  onUpload,
}: {
  preview: string;
  onUpload: (asset: Asset) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const upload = async (file: File | undefined) => {
    const project = useProjectStore.getState().project;
    if (!file || !project || busy) return;
    setBusy(true);
    try {
      const asset = await importImage(file, project);
      if (useProjectStore.getState().project?.id !== project.id)
        throw new UploadError("Project changed during upload. Upload again in this project.");
      onUpload(asset);
    } catch (error) {
      const message =
        error instanceof UploadError ? error.message : "That image couldn't be uploaded.";
      useEditorStore.getState().showToast(message, "error");
    } finally {
      setBusy(false);
    }
  };

  const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes("Files");
  const dropProps = {
    onDragOver: (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDragging(false);
      void upload(e.dataTransfer.files[0]);
    },
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={UPLOAD_ACCEPT}
        hidden
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {preview ? (
        <button
          type="button"
          className={styles.imageDrop}
          data-dragging={dragging || undefined}
          data-busy={busy || undefined}
          disabled={busy}
          title="Upload a new image"
          onClick={() => inputRef.current?.click()}
          {...dropProps}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.imagePreview} src={preview} alt="" draggable={false} />
          <span className={styles.imageOverlay}>
            {busy ? <Loader2 size={16} className="editor-spin" /> : <Upload size={16} />}
            <span>{busy ? "Processing…" : dragging ? "Drop to upload" : "Replace image"}</span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          className={styles.imageEmpty}
          data-dragging={dragging || undefined}
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          {...dropProps}
        >
          {busy ? <Loader2 size={16} className="editor-spin" /> : <ImagePlus size={16} />}
          <span>{busy ? "Processing…" : "Upload or drop an image"}</span>
        </button>
      )}
    </>
  );
}
