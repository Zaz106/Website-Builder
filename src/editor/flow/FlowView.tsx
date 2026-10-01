"use client";

import { registry } from "@/blocks/registry";
import {
  flowDepths,
  pagePath,
  siteFlow,
  type FlowLink,
  type FlowSection,
  type FlowShared,
  type PageDocument,
} from "@/core/project";
import type { BlockBehaviour } from "@/core/blocks";
import { AlertTriangle, Component, ExternalLink, EyeOff, FileText, Home, Zap } from "lucide-react";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flowCamera } from "../canvas/camera";
import canvasStyles from "../canvas/canvas.module.css";
import { World } from "../canvas/World";
import { useEditorStore } from "../store/editorStore";
import { useProject } from "../store/projectStore";
import styles from "./flow.module.css";

type Path = { key: string; d: string; from: string; to: string; broken?: boolean };

/**
 * The site's wiring: pages as cards arranged by clicks from home, every link drawn to the page
 * it opens, and the behaviour each block has built in. The cards sit on a surface that pans and
 * zooms like the page canvas. Read-only; clicking a card or a link opens it on the canvas.
 */
export function FlowView() {
  const project = useProject();
  const flow = useMemo(() => siteFlow(project, registry), [project]);
  const { levels, orphans } = useMemo(() => flowDepths(flow), [flow]);
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [paths, setPaths] = useState<Path[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [panning, setPanning] = useState(false);
  const fitRequest = useEditorStore((s) => s.fitRequest);
  const hasFitted = useRef(false);

  const pageById = useMemo(() => new Map(flow.pages.map((p) => [p.page.id, p])), [flow.pages]);

  useLayoutEffect(() => {
    const el = containerRef.current!;
    flowCamera.attach(el);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      flowCamera.wheel(e);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      flowCamera.detach(el);
    };
  }, []);

  // The first fit is instant; later ones (Ctrl+0, the toolbar) glide.
  useLayoutEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    flowCamera.fitBox(
      { x: 0, y: 0, width: root.offsetWidth, height: root.offsetHeight },
      hasFitted.current,
    );
    hasFitted.current = true;
  }, [fitRequest]);

  // Paths are drawn in the world's own (unscaled) coordinates, so they follow the camera for free.
  const measure = useCallback(() => {
    const root = contentRef.current;
    if (!root) return;
    const origin = root.getBoundingClientRect();
    const scale = origin.width / root.offsetWidth || 1;
    const next: Path[] = [];
    root.querySelectorAll<HTMLElement>("[data-link-to]").forEach((row, i) => {
      const to = row.dataset.linkTo!;
      const card = root.querySelector<HTMLElement>(`[data-page-card="${CSS.escape(to)}"]`);
      if (!card) return;
      const a = row.getBoundingClientRect();
      const b = card.getBoundingClientRect();
      const x1 = (a.right - origin.left) / scale;
      const y1 = (a.top + a.height / 2 - origin.top) / scale;
      const x2 = (b.left - origin.left) / scale;
      const y2 = (b.top - origin.top) / scale + 22;
      const bend = Math.max(48, Math.abs(x2 - x1) / 2);
      next.push({
        key: `${i}`,
        d: `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`,
        from: row.dataset.linkFrom!,
        to,
      });
    });
    setPaths(next);
  }, []);

  useLayoutEffect(() => {
    measure();
    const root = contentRef.current;
    if (!root) return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [measure, flow]);

  const open = (pageId: string, sectionId?: string) => {
    const store = useEditorStore.getState();
    store.setActivePage(pageId);
    if (sectionId) store.select({ kind: "section", id: sectionId }, { reveal: true });
    store.setView("canvas");
  };

  const columns: { title: string; pages: string[] }[] = levels.map((ids, depth) => ({
    title: depth === 0 ? "Home" : depth === 1 ? "1 click from home" : `${depth} clicks from home`,
    pages: ids,
  }));
  if (orphans.length) columns.push({ title: "Not linked from anywhere", pages: orphans });

  /** Drag the empty surface (or anything, with the middle button) to pan. */
  const onPointerDown = (e: React.PointerEvent) => {
    const onControl = (e.target as Element).closest("button, a");
    if (!(e.button === 1 || (e.button === 0 && !onControl))) return;
    e.preventDefault();
    let last = { x: e.clientX, y: e.clientY };
    setPanning(true);
    const move = (ev: PointerEvent) => {
      flowCamera.panBy(ev.clientX - last.x, ev.clientY - last.y);
      last = { x: ev.clientX, y: ev.clientY };
    };
    const up = () => {
      setPanning(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div
      ref={containerRef}
      className={`${canvasStyles.canvas} ${styles.flow}`}
      data-editor-canvas
      data-panning={panning || undefined}
      onPointerDown={onPointerDown}
    >
      <div className={styles.summary}>
        <span>
          {flow.pages.length} {flow.pages.length === 1 ? "page" : "pages"} · {flow.edges.length}{" "}
          {flow.edges.length === 1 ? "connection" : "connections"}
        </span>
        {flow.brokenLinks > 0 && (
          <span className={styles.warning}>
            <AlertTriangle size={13} /> {flow.brokenLinks} broken{" "}
            {flow.brokenLinks === 1 ? "link" : "links"}
          </span>
        )}
      </div>
      <World source="flowCamera">
        <div className={styles.content} ref={contentRef}>
          <svg className={styles.edges} aria-hidden="true">
            <defs>
              <marker
                id="flow-arrow"
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="7"
                markerHeight="7"
                orient="auto"
              >
                <path d="M0,0 L8,4 L0,8 z" fill="currentColor" />
              </marker>
            </defs>
            {paths.map((p) => (
              <path
                key={p.key}
                d={p.d}
                className={styles.edge}
                data-dim={(focus && focus !== p.from && focus !== p.to) || undefined}
                data-active={(focus && (focus === p.from || focus === p.to)) || undefined}
                markerEnd="url(#flow-arrow)"
              />
            ))}
          </svg>

          {flow.shared.length > 0 && (
            <section className={styles.column}>
              <h3 className={styles.columnTitle}>Shared components</h3>
              {flow.shared.map((source) => (
                <SharedCard
                  key={source.id}
                  source={source}
                  pageName={(id) => pageById.get(id)?.page.name ?? "Missing page"}
                  onFocus={setFocus}
                  onOpen={() => {
                    const pageId = source.usedOn[0];
                    const section = pageById
                      .get(pageId)
                      ?.sections.find((s) => s.sharedId === source.id);
                    if (pageId) open(pageId, section?.id);
                  }}
                />
              ))}
            </section>
          )}

          {columns.map((column) => (
            <section key={column.title} className={styles.column}>
              <h3 className={styles.columnTitle}>{column.title}</h3>
              {column.pages.map((id) => {
                const node = pageById.get(id);
                if (!node) return null;
                return (
                  <PageCard
                    key={id}
                    page={node.page}
                    sections={node.sections}
                    sharedName={(sid) => project.shared[sid]?.name ?? "Shared"}
                    pageName={(pid) => pageById.get(pid)?.page.name ?? "Missing page"}
                    onFocus={setFocus}
                    onOpen={open}
                  />
                );
              })}
            </section>
          ))}
        </div>
      </World>
    </div>
  );
}

function PageCard({
  page,
  sections,
  sharedName,
  pageName,
  onFocus,
  onOpen,
}: {
  page: PageDocument;
  sections: FlowSection[];
  sharedName: (id: string) => string;
  pageName: (id: string) => string;
  onFocus: (id: string | null) => void;
  onOpen: (pageId: string, sectionId?: string) => void;
}) {
  const Icon = page.slug === "" ? Home : FileText;
  return (
    <article
      className={styles.card}
      data-page-card={page.id}
      onMouseEnter={() => onFocus(page.id)}
      onMouseLeave={() => onFocus(null)}
    >
      <button type="button" className={styles.cardHeader} onClick={() => onOpen(page.id)}>
        <Icon size={14} />
        <span className={styles.cardTitle}>{page.name}</span>
        <span className={styles.cardPath}>{pagePath(page)}</span>
      </button>
      <ul className={styles.sections}>
        {sections.map((section) => (
          <li key={section.id} className={styles.section} data-hidden={section.hidden || undefined}>
            <button
              type="button"
              className={styles.sectionName}
              onClick={() => onOpen(page.id, section.id)}
            >
              {section.sharedId ? <Component size={12} /> : null}
              {section.hidden ? <EyeOff size={12} /> : null}
              <span>{section.sharedId ? sharedName(section.sharedId) : section.label}</span>
            </button>
            <LinkList
              links={section.links}
              from={page.id}
              pageName={pageName}
              onOpen={() => onOpen(page.id, section.id)}
            />
            <BehaviourList behaviours={section.behaviours} />
          </li>
        ))}
        {sections.length === 0 && <li className={styles.empty}>No sections yet</li>}
      </ul>
    </article>
  );
}

function SharedCard({
  source,
  pageName,
  onFocus,
  onOpen,
}: {
  source: FlowShared;
  pageName: (id: string) => string;
  onFocus: (id: string | null) => void;
  onOpen: () => void;
}) {
  const used = source.usedOn.length;
  return (
    <article
      className={styles.card}
      data-shared=""
      onMouseEnter={() => onFocus(source.id)}
      onMouseLeave={() => onFocus(null)}
    >
      <button type="button" className={styles.cardHeader} onClick={onOpen} disabled={!used}>
        <Component size={14} />
        <span className={styles.cardTitle}>{source.name}</span>
        <span className={styles.cardPath}>
          {used === 0 ? "Unused" : `On ${used} ${used === 1 ? "page" : "pages"}`}
        </span>
      </button>
      <div className={styles.sharedBody}>
        <LinkList links={source.links} from={source.id} pageName={pageName} onOpen={onOpen} />
        <BehaviourList behaviours={source.behaviours} />
        {source.links.length === 0 && source.behaviours.length === 0 && (
          <p className={styles.empty}>No links</p>
        )}
      </div>
    </article>
  );
}

function LinkList({
  links,
  from,
  pageName,
  onOpen,
}: {
  links: FlowLink[];
  from: string;
  pageName: (id: string) => string;
  onOpen: () => void;
}) {
  if (!links.length) return null;
  return (
    <ul className={styles.links}>
      {links.map((link, i) => (
        <li key={`${link.field}-${i}`}>
          <button
            type="button"
            className={styles.link}
            data-broken={(link.kind === "page" && link.broken) || undefined}
            data-link-to={
              link.kind === "page" && !link.broken && link.pageId !== from ? link.pageId : undefined
            }
            data-link-from={from}
            onClick={onOpen}
            title={link.kind === "external" ? link.href : undefined}
          >
            <span className={styles.linkLabel}>{link.label || link.field || "Link"}</span>
            <span className={styles.linkTarget}>
              {link.kind === "external" ? (
                <>
                  <ExternalLink size={11} /> {hostname(link.href)}
                </>
              ) : link.broken ? (
                <>
                  <AlertTriangle size={11} /> Missing {link.targetSectionId ? "section" : "page"}
                </>
              ) : (
                <>
                  {pageName(link.pageId)}
                  {link.targetSectionId ? " · section" : ""}
                </>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function BehaviourList({ behaviours }: { behaviours: readonly BlockBehaviour[] }) {
  if (!behaviours.length) return null;
  return (
    <ul className={styles.behaviours}>
      {behaviours.map((b) => (
        <li key={`${b.trigger}-${b.event}`} className={styles.behaviour}>
          <Zap size={11} />
          <span>{b.effect}</span>
        </li>
      ))}
    </ul>
  );
}

function hostname(href: string) {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href;
  }
}
