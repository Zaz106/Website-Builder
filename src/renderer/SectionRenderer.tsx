import {
  resolveContent,
  type BlockComponentProps,
  type BlockRegistry,
  type LinkResolver,
} from "@/core/blocks";
import { resolveShared } from "@/core/project/shared";
import type { Asset, SectionInstance, SharedSection } from "@/core/project/types";
import {
  backgroundLayers,
  elementStylesCss,
  resolveSectionTheme,
  sanitizeSectionLayout,
  sectionSpacingCss,
  themeToCssVars,
  type SiteTheme,
} from "@/core/theme";
import type { ComponentType, CSSProperties } from "react";
import styles from "./renderer.module.css";
import { sanitizeOverrides } from "@/core/theme/overrides";

type Props = {
  section: SectionInstance;
  theme: SiteTheme;
  registry: BlockRegistry;
  /** Uploaded images referenced as `asset:<id>`; exports rewrite those to files instead */
  assets?: Record<string, Asset>;
  /** Shared components, for sections that are instances of one */
  shared?: Record<string, SharedSection>;
  /** Turns `page:<id>` link references into paths */
  links?: LinkResolver;
  /** States the editor forces for preview, e.g. `{ menu: "open" }` */
  state?: Record<string, string>;
};

export function SectionRenderer({
  section: instance,
  theme,
  registry,
  assets,
  shared,
  links,
  state,
}: Props) {
  const section = resolveShared(instance, shared);
  const definition = registry.get(section.variant);
  if (!definition) {
    return (
      <div data-section-id={section.id} className={styles.missing}>
        Missing block “{section.variant}”
      </div>
    );
  }

  const overrides = sanitizeOverrides(
    section.overrides,
    definition.design?.slots,
    definition.design?.root,
  );
  const resolved = resolveSectionTheme(theme, overrides);
  const resolveAsset = (id: string) =>
    assets?.[id]?.type === "image" ? assets[id].src : undefined;
  // resolveContent guarantees the shape the block's fields declare and sanitises URLs.
  const content = resolveContent(definition, section.props, {
    asset: resolveAsset,
    link: links,
    attachment: (id) => {
      const asset = assets?.[id];
      if (asset?.type === "video") return { href: asset.src };
      if (asset?.type === "file")
        return {
          href: asset.src.startsWith("/")
            ? asset.src
            : `data:application/octet-stream;base64,${asset.src}`,
          download: asset.filename,
        };
      return undefined;
    },
  });
  const brandLogo = theme.brand?.logos[resolved.mode];
  if (
    brandLogo?.src &&
    definition.fields.logoImage?.kind === "image" &&
    !(content.logoImage as { src?: string } | undefined)?.src
  ) {
    content.logoImage = resolveContent(
      definition,
      { ...section.props, logoImage: brandLogo },
      { asset: resolveAsset },
    ).logoImage;
  }
  const root = definition.design?.root ?? {};
  const layout = sanitizeSectionLayout(overrides?.layout);
  // Every value in this CSS comes from a validated, bounded control (see slots.ts, layout.ts).
  const css = [
    elementStylesCss(section.id, definition.design?.slots, theme.styles, overrides?.slots),
    root.spacing === false ? "" : sectionSpacingCss(section.id, theme.layout, layout),
  ]
    .filter(Boolean)
    .join("\n");
  const layers = backgroundLayers(overrides?.background, resolved, resolveAsset);
  const Block = definition.component as ComponentType<BlockComponentProps<Record<string, unknown>>>;
  const width = root.width === false ? undefined : layout?.width;
  const vars: Record<string, string> = {
    ...themeToCssVars(resolved, width),
    background: resolved.background,
  };
  // Blocks paint var(--section-bg); clear it so the layers behind the content show through.
  if (layers) vars["--section-bg"] = "transparent";
  return (
    <div
      id={section.id}
      data-section-id={section.id}
      className={styles.section}
      style={vars as CSSProperties}
    >
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      {layers && (
        <div className={styles.background} aria-hidden="true">
          {layers.image && (
            <div
              className={styles.backgroundImage}
              style={{
                backgroundImage: layers.image.url,
                backgroundPosition: layers.image.position,
                filter: layers.image.blur ? `blur(${layers.image.blur}px)` : undefined,
                // Bleed past the edges so the blur doesn't fade the section's borders.
                inset: layers.image.blur ? `-${layers.image.blur * 2}px` : undefined,
              }}
            />
          )}
          {layers.overlay && (
            <div className={styles.backgroundOverlay} style={{ backgroundImage: layers.overlay }} />
          )}
        </div>
      )}
      <Block id={section.id} content={content} theme={resolved} state={state} />
    </div>
  );
}
