"use client";

import { registry } from "@/blocks/registry";
import { getDefaultContent, type AnyBlockDefinition } from "@/core/blocks";
import type { SectionOverrides, SiteTheme } from "@/core/theme";
import { SectionRenderer, SiteRoot } from "@/renderer";
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useProjectStore } from "../store/projectStore";
import styles from "./panels.module.css";

const RENDER_WIDTH = 1280;

/**
 * A live, non-interactive miniature of a block rendered with the site theme — with its default
 * content, or with given props (e.g. the selected section's content in another layout).
 */
export function BlockThumbnail({
  definition,
  theme,
  props,
  overrides,
  width = 236,
  responsive = false,
}: {
  definition: AnyBlockDefinition;
  theme: SiteTheme;
  props?: Record<string, unknown>;
  overrides?: SectionOverrides;
  width?: number;
  responsive?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [measuredWidth, setMeasuredWidth] = useState(width);
  useLayoutEffect(() => {
    if (!responsive || !ref.current) return;
    const el = ref.current;
    const measure = () => setMeasuredWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [responsive]);
  const section = useMemo(
    () => ({
      id: `thumb-${definition.variant}`,
      type: definition.type,
      variant: definition.variant,
      version: definition.version,
      props: props ?? getDefaultContent(definition),
      overrides,
    }),
    [definition, props, overrides],
  );
  const assets = useProjectStore((s) => s.project?.assets);
  const scale = (responsive ? measuredWidth : width) / RENDER_WIDTH;

  return (
    <div
      ref={ref}
      className={styles.thumb}
      style={
        responsive
          ? { width: "100%", aspectRatio: "1 / 0.56" }
          : { width, height: Math.round(width * 0.56) }
      }
      aria-hidden="true"
      inert
    >
      <div
        className={styles.thumbInner}
        style={
          {
            width: RENDER_WIDTH,
            transform: `scale(${scale})`,
            "--preview-vh": "720px",
          } as CSSProperties
        }
      >
        <SiteRoot theme={theme}>
          <SectionRenderer section={section} theme={theme} registry={registry} assets={assets} />
        </SiteRoot>
      </div>
    </div>
  );
}
