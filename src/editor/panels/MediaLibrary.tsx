"use client";
/* eslint-disable @next/next/no-img-element -- Uploaded library previews are already processed local data images. */
import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import {
  createId,
  collectAssetRefs,
  sanitizeFilename,
  assetStorageSize,
  resolveShared,
} from "@/core/project";
import { resolveContent } from "@/core/blocks";
import { registry } from "@/blocks/registry";
import { importImage, UPLOAD_ACCEPT } from "../assets/importImage";
import { dispatch, useProject, useProjectStore } from "../store/projectStore";
import { useEditorStore } from "../store/editorStore";
import { Button, Menu, TextInput } from "../ui/controls";
import { Select } from "../ui/Select";
import styles from "./panels.module.css";

export function MediaLibrary() {
  const project = useProject();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [videoUrl, setVideoUrl] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLDetailsElement>(null);
  const report = (e: unknown) => useEditorStore.getState().showToast((e as Error).message, "error");
  const upload = async (files: FileList | null) => {
    if (!files) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        const current = useProjectStore.getState().project!;
        if (current.id !== project.id) throw new Error("Project changed during upload.");
        if (file.type.startsWith("image/")) {
          const asset = await importImage(file, current);
          if (useProjectStore.getState().project?.id !== project.id)
            throw new Error("Project changed during upload.");
          dispatch({ type: "asset.add", asset });
          continue;
        }
        const extension = file.name.split(".").pop()?.toLowerCase();
        if (
          !extension ||
          !["pdf", "txt", "csv", "zip"].includes(extension) ||
          !file.size ||
          file.size > 2_000_000
        )
          throw new Error("Files must be PDF, TXT, CSV or ZIP, up to 2 MB.");
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (useProjectStore.getState().project?.id !== project.id)
          throw new Error("Project changed during upload.");
        let binary = "";
        for (let i = 0; i < bytes.length; i += 8192)
          binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        const src = btoa(binary);
        if (assetStorageSize(current) + src.length > 25_000_000)
          throw new Error("Library storage limit reached. Remove unused assets first.");
        dispatch({
          type: "asset.add",
          asset: {
            id: createId("file"),
            type: "file",
            filename: sanitizeFilename(file.name, extension),
            mimeType: "application/octet-stream",
            bytes: file.size,
            src,
          },
        });
      }
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  const addVideo = () => {
    try {
      const url = new URL(videoUrl);
      const id =
        url.hostname === "youtu.be"
          ? url.pathname.slice(1)
          : ["www.youtube.com", "youtube.com", "m.youtube.com"].includes(url.hostname)
            ? (url.searchParams.get("v") ?? url.pathname.split("/").pop())
            : null;
      if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id) || !name.trim())
        throw new Error("Enter a name and a valid YouTube video URL.");
      if (
        dispatch({
          type: "asset.add",
          asset: {
            id: createId("video"),
            type: "video",
            provider: "youtube",
            videoId: id,
            filename: name.trim().slice(0, 100),
            src: `https://www.youtube.com/watch?v=${id}`,
          },
        })
      ) {
        setVideoUrl("");
        setName("");
      }
    } catch (e) {
      report(e);
    }
  };
  const sections = project.pages.flatMap((page) =>
    page.sections.map((instance) => ({ page, section: resolveShared(instance, project.shared) })),
  );
  const remote = new Map<string, string>();
  for (const { section } of sections) {
    const def = registry.get(section.variant);
    if (!def) continue;
    const visit = (value: unknown) => {
      if (value && typeof value === "object") {
        const record = value as Record<string, unknown>;
        if (typeof record.src === "string" && /^https?:\/\//.test(record.src))
          remote.set(record.src, typeof record.alt === "string" ? record.alt : "Remote image");
        Object.values(record).forEach(visit);
      }
    };
    visit(resolveContent(def, section.props));
  }
  return (
    <div className={styles.mediaLibrary}>
      <TextInput
        aria-label="Search media"
        placeholder="Search media…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <Select
        aria-label="Media kind"
        variant="ghost"
        className={styles.contextSelect}
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All" },
          { value: "file", label: "Files" },
          { value: "video", label: "Videos" },
          { value: "image", label: "Images" },
        ]}
      />
      <Menu
        align="left"
        trigger={({ open, toggle }) => (
          <Button
            disabled={busy}
            variant="ghost"
            aria-label="Add media"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={toggle}
          >
            <Plus size={15} />
            Add media
          </Button>
        )}
        items={[
          { label: "Upload images or files", onSelect: () => input.current?.click() },
          {
            label: "Add YouTube reference",
            onSelect: () => {
              if (video.current) {
                video.current.open = true;
                video.current.querySelector<HTMLInputElement>("input")?.focus();
              }
            },
          },
        ]}
      />
      <input
        ref={input}
        hidden
        aria-label="Upload media"
        type="file"
        multiple
        disabled={busy}
        accept={`${UPLOAD_ACCEPT},.pdf,.txt,.csv,.zip`}
        onChange={(e) => {
          void upload(e.target.files);
          e.target.value = "";
        }}
      />
      <small>Images or PDF/TXT/CSV/ZIP files up to 2 MB. Videos are named YouTube links.</small>
      <details ref={video}>
        <summary>Add YouTube reference</summary>
        <TextInput
          aria-label="Video name"
          placeholder="Video name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextInput
          aria-label="YouTube URL"
          placeholder="YouTube URL"
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
        />
        <Button onClick={addVideo}>Add reference</Button>
      </details>
      {Object.values(project.assets)
        .filter(
          (a) =>
            (filter === "all" || a.type === filter) &&
            a.filename.toLowerCase().includes(query.toLowerCase()),
        )
        .map((asset) => {
          const used = sections
            .filter(({ section }) => {
              const definition = registry.get(section.variant);
              return collectAssetRefs([
                { props: definition ? resolveContent(definition, section.props) : section.props },
              ]).has(asset.id);
            })
            .map(({ page, section }) => `${page.name}: ${section.name ?? section.variant}`);
          if (collectAssetRefs([{ props: project.theme.brand?.logos ?? {} }]).has(asset.id))
            used.push("Brand logos");
          return (
            <article key={asset.id} className={styles.mediaCard}>
              {/* Local data images are already resized on upload; Next image optimization adds no value. */}
              {asset.type === "image" && (
                <img src={asset.src} alt={asset.alt} width={120} height={80} />
              )}
              <strong>{asset.filename}</strong>
              <span>{asset.type}</span>
              <small>
                {used.length ? `Used by ${used.join(", ")}` : "Unused — retained in Library"}
              </small>
              {asset.type !== "image" && (
                <small>Choose this asset in a link field to use it on the site.</small>
              )}
              <Button
                size="small"
                variant="danger"
                aria-label={`Remove ${asset.filename}`}
                disabled={!!used.length}
                onClick={() => dispatch({ type: "asset.remove", assetId: asset.id })}
              >
                Remove
              </Button>
            </article>
          );
        })}
      {(filter === "all" || filter === "image") &&
        [...remote]
          .filter(([src, label]) => `${src} ${label}`.toLowerCase().includes(query.toLowerCase()))
          .map(([src, label]) => (
            <article key={src} className={styles.mediaCard}>
              <span>{label || "Remote image"}</span>
              <small>{src}</small>
              <small>Used remote media · edit its block field</small>
            </article>
          ))}
    </div>
  );
}
