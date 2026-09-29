"use client";

import { registry } from "@/blocks/registry";
import { getDefaultContent, type AnyBlockDefinition } from "@/core/blocks";
import type { SectionOverrides, SiteTheme } from "@/core/theme";
import { SectionRenderer, SiteRoot } from "@/renderer";
import { useMemo, type CSSProperties } from "react";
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
}: {
  definition: AnyBlockDefinition;
  theme: SiteTheme;
  props?: Record<string, unknown>;
  overrides?: SectionOverrides;
  width?: number;
}) {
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
  const scale = width / RENDER_WIDTH;

  return (
    <div
      className={styles.thumb}
      style={{ width, height: Math.round(width * 0.56) }}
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
