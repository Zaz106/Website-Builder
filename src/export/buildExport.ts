import { pageLinkResolver, resolveContent, type BlockRegistry } from "@/core/blocks";
import { resolveShared } from "@/core/project/shared";
import {
  collectAssetRefs,
  isValidAsset,
  parseAssetDataUrl,
  sniffImageType,
  STORED_IMAGE_TYPES,
} from "@/core/project/assets";
import type { Asset, ProjectDocument } from "@/core/project/types";
import { collectFontNames, LOCAL_FONT_FILES, localFontFaceCss } from "@/core/theme";
import fs from "node:fs/promises";
import path from "node:path";
import { nextFiles, viteFiles } from "./templates";

export type ExportTarget = "next" | "vite";

/** Source folders copied verbatim into every export. None of them may import editor code. */
const SHARED_DIRS = ["src/core/theme", "src/core/blocks", "src/renderer", "src/blocks/_shared"];
const SHARED_FILES = ["src/core/project/types.ts", "src/core/project/shared.ts"];

// Paths are listed in next.config.ts outputFileTracingIncludes; don't let the bundler trace the whole repo.
const resolveIn = (root: string, ...parts: string[]) =>
  path.join(/*turbopackIgnore: true*/ root, ...parts);

const isSourceFile = (name: string) => !/\.test\.tsx?$/.test(name);

async function readTree(root: string, dir: string, out: Map<string, Buffer>) {
  const entries = await fs.readdir(resolveIn(root, dir), { withFileTypes: true });
  for (const entry of entries) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) await readTree(root, rel, out);
    else if (isSourceFile(entry.name)) out.set(rel, await fs.readFile(resolveIn(root, rel)));
  }
}

/** An uploaded image as a file, after re-checking that its bytes are the format it claims. */
function assetFile(asset: Asset | undefined): { path: string; data: Buffer } | null {
  if (!asset || !isValidAsset(asset)) return null;
  if (asset.type === "video") return null;
  if (asset.type === "file")
    return { path: `assets/${asset.id}-${asset.filename}`, data: Buffer.from(asset.src, "base64") };
  const parsed = parseAssetDataUrl(asset.src);
  if (!parsed) return null;
  const data = Buffer.from(parsed.base64, "base64");
  if (sniffImageType(data) !== parsed.mimeType) return null;
  return { path: `assets/${asset.id}.${STORED_IMAGE_TYPES[parsed.mimeType]}`, data };
}

function registrySource(variants: { variant: string; type: string }[]) {
  const ident = (v: string) => v.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
  return `import { createRegistry } from "@/core/blocks";
${variants.map((v) => `import ${ident(v.variant)} from "./${v.type}/${v.variant}";`).join("\n")}

export const registry = createRegistry([
${variants.map((v) => `  ${ident(v.variant)},`).join("\n")}
]);
`;
}

/**
 * Builds the file map for an exported project. Blocks, renderer and theme are copied from this
 * repo unchanged, so the export renders exactly what the editor showed. Only the app shell,
 * the registry of used blocks and project.json are generated.
 */
export async function buildExport(
  project: ProjectDocument,
  target: ExportTarget,
  registry: BlockRegistry,
  root = process.cwd(),
): Promise<Map<string, Buffer | string>> {
  const files = new Map<string, Buffer | string>();

  const assetPaths = new Map<string, string>();
  const assets: Record<string, Asset> = {};
  // Shared components are inlined: each exported page carries its own resolved copy.
  const visiblePages = project.pages.map((page) => ({
    page,
    sections: page.sections
      .filter((s) => !s.hidden)
      .map((s) => {
        const { sharedId: _, ...section } = resolveShared(s, project.shared);
        return section;
      }),
  }));
  const resolvedSections = visiblePages.flatMap((p) =>
    p.sections.map((section) => {
      const def = registry.get(section.variant);
      return { ...section, props: def ? resolveContent(def, section.props) : section.props };
    }),
  );
  for (const id of collectAssetRefs([
    ...resolvedSections,
    { props: project.theme.brand?.logos ?? {} },
  ])) {
    const file = assetFile(project.assets[id]);
    if (project.assets[id]?.type === "video") {
      assets[id] = project.assets[id];
      continue;
    }
    if (!file)
      throw new Error(
        `Cannot export: referenced asset "${id}" is missing or invalid. Replace its reference before exporting.`,
      );
    files.set(`public/${file.path}`, file.data);
    assetPaths.set(id, `/${file.path}`);
    assets[id] = { ...project.assets[id], src: `/${file.path}` };
  }

  const used = new Map<string, { variant: string; type: string }>();
  const pages = visiblePages.map(({ page, sections }) => {
    const link = pageLinkResolver(project.pages, page.id);
    return {
      ...page,
      sections: sections.flatMap((section) => {
        const def = registry.get(section.variant);
        if (!def)
          throw new Error(
            `Cannot export page "${page.name}": block "${section.variant}" (${section.id}) is unavailable. Replace or hide it before exporting.`,
          );
        used.set(def.variant, { variant: def.variant, type: def.type });
        // Store fully resolved props so the export never depends on editor-side defaults;
        // uploaded images point at the files written above and page links are real paths.
        const props = resolveContent(def, section.props, {
          asset: (id) => (project.assets[id]?.type === "image" ? assetPaths.get(id) : undefined),
          attachment: (id) => {
            const asset = project.assets[id];
            if (asset?.type === "video") return { href: asset.src };
            if (asset?.type === "file" && assetPaths.has(id))
              return { href: assetPaths.get(id)!, download: asset.filename };
            return undefined;
          },
          link,
        });
        return [{ ...section, props }];
      }),
    };
  });

  const tree = new Map<string, Buffer>();
  for (const dir of SHARED_DIRS) await readTree(root, dir, tree);
  for (const variant of used.values()) {
    await readTree(root, `src/blocks/${variant.type}/${variant.variant}`, tree);
  }
  for (const file of SHARED_FILES) tree.set(file, await fs.readFile(resolveIn(root, file)));
  for (const [rel, content] of tree) files.set(rel, content);

  const sortedUsed = [...used.values()].sort((a, b) => a.variant.localeCompare(b.variant));
  files.set("src/blocks/registry.ts", registrySource(sortedUsed));

  const theme = structuredClone(project.theme);
  if (theme.brand)
    for (const mode of ["light", "dark"] as const) {
      const logo = theme.brand.logos[mode];
      if (logo.src.startsWith("asset:")) logo.src = assetPaths.get(logo.src.slice(6)) ?? "";
    }
  const exported: ProjectDocument = { ...project, theme, pages, assets, shared: {} };
  files.set("src/project.json", `${JSON.stringify(exported, null, 2)}\n`);

  const fonts = collectFontNames(exported, [project.theme.fonts.heading, project.theme.fonts.body]);
  files.set("src/fonts.css", `${localFontFaceCss(fonts, "/fonts/")}\n`);
  for (const font of fonts) {
    for (const { file } of LOCAL_FONT_FILES[font] ?? []) {
      files.set(`public/fonts/${file}`, await fs.readFile(resolveIn(root, "public/fonts", file)));
    }
    if (LOCAL_FONT_FILES[font]) {
      const license = resolveIn(root, "public/fonts", `${font}-LICENSE.txt`);
      await fs
        .readFile(license)
        .then((buf) => files.set(`public/fonts/${font}-LICENSE.txt`, buf))
        .catch(() => undefined);
    }
  }

  const app = target === "next" ? nextFiles(exported, fonts) : viteFiles(exported, fonts);
  if (target === "next" && !pages.some((p) => p.slug)) delete app["src/app/[slug]/page.tsx"];
  for (const [rel, content] of Object.entries(app)) files.set(rel, content);

  return files;
}
