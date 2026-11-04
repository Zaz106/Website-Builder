import { sanitizeProps, type BlockRegistry } from "../blocks";
import { keyedItems } from "../blocks/elements";
import type { FieldMap } from "../blocks/fields";
import { sanitizeSiteLayout } from "../theme/layout";
import { sanitizeOverrides } from "../theme/overrides";
import { sanitizeSiteStyles } from "../theme/slots";
import { pruneAssets } from "./assets";
import { convertLegacyState, isLegacyState } from "./legacy";
import { migrateV1, migrateV2, type RawDocument } from "./migrations";
import { projectSchema } from "./schema";
import { pruneShared } from "./shared";
import { CURRENT_SCHEMA_VERSION, type ProjectDocument } from "./types";

/**
 * Document migrations, keyed by the version they upgrade *from*.
 * Add `2: (doc) => ({ ...doc, schemaVersion: 3, ... })` etc. as the schema evolves; never edit old entries.
 */
const MIGRATIONS: Record<number, (doc: RawDocument, registry: BlockRegistry) => RawDocument> = {
  5: (doc) => {
    const theme = doc.theme as unknown as ProjectDocument["theme"];
    const brand = theme.brand ?? {
      logos: { light: { src: "", alt: "" }, dark: { src: "", alt: "" } },
      families: [...new Set(Object.values(theme.fonts))].slice(0, 3),
      schemes: [],
    };
    return {
      ...doc,
      schemaVersion: 6,
      theme: {
        ...theme,
        brand: {
          ...brand,
          activeThemeId: "theme_default",
          themes: [
            {
              id: "theme_default",
              name: "Theme 1",
              palettes: structuredClone(theme.palettes),
              fonts: { ...theme.fonts },
            },
          ],
        },
      },
    };
  },
  1: migrateV1,
  2: migrateV2,
  4: (doc) => {
    const theme = doc.theme as unknown as ProjectDocument["theme"];
    return {
      ...doc,
      schemaVersion: 5,
      theme: {
        ...theme,
        brand: theme.brand ?? {
          logos: { light: { src: "", alt: "" }, dark: { src: "", alt: "" } },
          families: [...new Set(Object.values(theme.fonts))].slice(0, 3),
          schemes: [],
        },
      },
    };
  },
  3: (doc, registry) => {
    const upgrade = (section: { variant: string; props: Record<string, unknown> }) => {
      const def = registry.get(section.variant);
      if (!def) return;
      for (const [key, field] of Object.entries(def.fields as FieldMap)) {
        if (field.kind === "repeater" && Array.isArray(section.props?.[key])) {
          const items = section.props[key] as unknown[];
          if (items.every((item) => item && typeof item === "object" && !Array.isArray(item))) {
            section.props[key] = keyedItems(items as Record<string, unknown>[]);
          }
        }
      }
    };
    for (const page of (doc.pages ?? []) as {
      sections: { variant: string; props: Record<string, unknown> }[];
    }[]) {
      for (const section of page.sections ?? []) upgrade(section);
    }
    for (const section of Object.values(doc.shared ?? {}) as {
      variant: string;
      props: Record<string, unknown>;
    }[])
      upgrade(section);
    return { ...doc, schemaVersion: 4 };
  },
};

export type LoadResult = {
  project: ProjectDocument;
  warnings: string[];
};

export class ProjectLoadError extends Error {}

const stable = (value: unknown): string =>
  JSON.stringify(value, (_key, node) =>
    node && typeof node === "object" && !Array.isArray(node)
      ? Object.fromEntries(
          Object.keys(node)
            .sort()
            .map((key) => [key, node[key]]),
        )
      : node,
  );

/** Turns anything previously saved (legacy state or any schema version) into a valid current document. */
export function migrateProject(raw: unknown, registry: BlockRegistry): LoadResult {
  const warnings: string[] = [];
  let doc: unknown = raw;

  if (isLegacyState(doc)) {
    doc = convertLegacyState(doc, registry);
    warnings.push("Converted a project saved by the original builder.");
  }

  if (
    typeof doc !== "object" ||
    doc === null ||
    typeof (doc as RawDocument).schemaVersion !== "number"
  ) {
    throw new ProjectLoadError("Not a project document");
  }

  let current = doc as RawDocument;
  while (current.schemaVersion < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATIONS[current.schemaVersion];
    if (!step) throw new ProjectLoadError(`No migration from schema v${current.schemaVersion}`);
    try {
      current = step(current, registry);
    } catch (error) {
      if (error instanceof ProjectLoadError) throw error;
      throw new ProjectLoadError(`Could not upgrade project from schema v${current.schemaVersion}`);
    }
  }
  if (current.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new ProjectLoadError(
      `Project was saved by a newer version of the builder (schema v${current.schemaVersion})`,
    );
  }

  const parsed = projectSchema.safeParse(current);
  if (!parsed.success) {
    throw new ProjectLoadError(
      `Invalid project: ${parsed.error.issues[0]?.message ?? "unknown error"}`,
    );
  }
  const project = parsed.data as ProjectDocument;
  project.theme.styles = sanitizeSiteStyles(project.theme.styles);
  project.theme.layout = sanitizeSiteLayout(project.theme.layout);

  const missing = new Set<string>();
  const upgrade = (section: {
    variant: string;
    version: number;
    props: Record<string, unknown>;
    overrides?: ProjectDocument["pages"][number]["sections"][number]["overrides"];
  }) => {
    const def = registry.get(section.variant);
    if (!def) {
      missing.add(section.variant);
      return;
    }
    if (section.version < def.version) {
      section.props = def.migrate ? def.migrate(section.props, section.version) : section.props;
      section.version = def.version;
    }
    const normalized = sanitizeProps(def, section.props);
    if (stable(normalized) !== stable(section.props))
      warnings.push(`Normalised content for ${section.variant}.`);
    section.props = normalized;
    const overrides = sanitizeOverrides(section.overrides, def.design?.slots, def.design?.root);
    if (overrides) section.overrides = overrides;
    else delete section.overrides;
  };

  for (const source of Object.values(project.shared)) upgrade(source);
  for (const page of project.pages) {
    for (const section of page.sections) {
      const source = section.sharedId ? project.shared[section.sharedId] : undefined;
      if (section.sharedId && !source) {
        warnings.push(`A shared section was missing and has been detached.`);
        delete section.sharedId;
      }
      if (source) {
        section.type = source.type;
        section.variant = source.variant;
        section.version = source.version;
        section.props = {};
        delete section.overrides;
        continue;
      }
      upgrade(section);
    }
  }
  for (const variant of missing) warnings.push(`Block "${variant}" is no longer available.`);

  pruneShared(project);
  const { invalid } = pruneAssets(project);
  if (invalid)
    warnings.push(`Removed ${invalid} image${invalid === 1 ? "" : "s"} that failed validation.`);

  return { project, warnings };
}
