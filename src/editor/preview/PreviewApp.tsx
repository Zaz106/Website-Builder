"use client";

import { registry } from "@/blocks/registry";
import { pageLinkResolver } from "@/core/blocks";
import { migrateProject, pagePath, type ProjectDocument } from "@/core/project";
import { collectFontNames, googleFontsHref } from "@/core/theme";
import { PageRenderer } from "@/renderer";
import { ArrowLeft, Maximize2, Smartphone, Tablet } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import "../editor.css";
import { repository } from "../persistence/repository";
import { Select } from "../ui/Select";
import { useEditorTheme } from "../theme/useEditorTheme";
import styles from "./preview.module.css";

type Device = "full" | "tablet" | "mobile";
const DEVICE_WIDTH: Record<Exclude<Device, "full">, number> = { tablet: 768, mobile: 390 };

type LoadState = { project: ProjectDocument | null; error: string | null };

async function readSavedProject(): Promise<LoadState> {
  const id = await repository.getCurrentId();
  const raw = id ? await repository.load(id) : null;
  if (!raw) return { project: null, error: "No project found. Open the editor first." };
  try {
    return { project: migrateProject(raw, registry).project, error: null };
  } catch (e) {
    return { project: null, error: (e as Error).message };
  }
}

/** Full-page preview of the saved project, updating live as the editor saves. */
export function PreviewApp() {
  useEditorTheme();
  const params = useSearchParams();
  const router = useRouter();
  const path = params.get("page") ?? "/";
  const [state, setState] = useState<LoadState>({ project: null, error: null });
  const [device, setDevice] = useState<Device>("full");
  const { project, error } = state;

  useEffect(() => {
    let active = true;
    const reload = () => readSavedProject().then((next) => active && setState(next));
    reload();
    const unsubscribe = repository.subscribe(() => reload());
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const page = project?.pages.find((p) => pagePath(p) === path) ?? project?.pages[0];

  useEffect(() => {
    if (page) document.title = page.seo.title || page.name;
  }, [page]);

  // Links between pages of the site navigate within the preview.
  const onClick = (e: React.MouseEvent) => {
    const anchor = (e.target as HTMLElement).closest("a");
    const href = anchor?.getAttribute("href");
    if (
      !href ||
      !project ||
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      anchor?.target ||
      anchor?.hasAttribute("download")
    )
      return;
    if (href.startsWith("/preview?")) {
      e.preventDefault();
      router.push(href, { scroll: false });
      return;
    }
    if (href === "#" || href.startsWith("#")) {
      if (href === "#") e.preventDefault();
      return;
    }
    const [pathPart, hash] = href.split("#");
    const target = project.pages.find((p) => pagePath(p) === pathPart);
    if (target) {
      e.preventDefault();
      router.push(
        `/preview?page=${encodeURIComponent(pagePath(target))}${hash ? `#${hash}` : ""}`,
        { scroll: false },
      );
    }
  };

  useEffect(() => {
    const scroll = () => {
      let hash = window.location.hash.slice(1);
      try {
        hash = decodeURIComponent(hash);
      } catch {
        /* Keep malformed hashes inert. */
      }
      if (hash) document.getElementById(hash)?.scrollIntoView();
      else window.scrollTo(0, 0);
    };
    const frame = requestAnimationFrame(scroll);
    window.addEventListener("hashchange", scroll);
    window.addEventListener("popstate", scroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", scroll);
      window.removeEventListener("popstate", scroll);
    };
  }, [page, params]);

  if (error) return <div className={styles.message}>{error}</div>;
  if (!project || !page) return <div className={styles.message}>Loading preview…</div>;

  const fonts = collectFontNames(project, [project.theme.fonts.heading, project.theme.fonts.body]);
  const href = googleFontsHref(fonts, project.theme.brand?.fontWeights);
  const framed = device !== "full";

  return (
    <div className={styles.root} data-framed={framed || undefined}>
      {href && <link rel="stylesheet" href={href} precedence="default" />}
      <div
        className={styles.page}
        style={
          framed
            ? ({ width: DEVICE_WIDTH[device], "--preview-vh": "844px" } as CSSProperties)
            : undefined
        }
        onClickCapture={onClick}
      >
        <PageRenderer
          page={page}
          theme={project.theme}
          registry={registry}
          assets={project.assets}
          shared={project.shared}
          pages={project.pages}
          links={(pageId, sectionId) => {
            const destination = pageLinkResolver(project.pages, page.id)(pageId, sectionId);
            if (!destination || destination.startsWith("#")) return destination;
            const [path, hash] = destination.split("#");
            return `/preview?page=${encodeURIComponent(path)}${hash ? `#${hash}` : ""}`;
          }}
        />
      </div>

      <nav className={styles.bar} aria-label="Preview controls" data-editor-chrome="">
        <Link href="/" className={styles.barButton}>
          <ArrowLeft size={14} /> Editor
        </Link>
        <span className={styles.divider} />
        <Select
          variant="ghost"
          aria-label="Page"
          value={pagePath(page)}
          options={project.pages.map((p) => ({
            value: pagePath(p),
            label: p.name,
            hint: pagePath(p),
          }))}
          onChange={(value) => router.push(`/preview?page=${encodeURIComponent(value)}`)}
        />
        <span className={styles.divider} />
        {(
          [
            ["full", Maximize2, "Full width"],
            ["tablet", Tablet, "Tablet (768px)"],
            ["mobile", Smartphone, "Mobile (390px)"],
          ] as const
        ).map(([value, Icon, label]) => (
          <button
            key={value}
            type="button"
            className={styles.barButton}
            data-active={device === value || undefined}
            aria-label={label}
            title={label}
            onClick={() => setDevice(value)}
          >
            <Icon size={14} />
          </button>
        ))}
      </nav>
    </div>
  );
}
