import { getDefaultContent, type AnyBlockDefinition, type BlockRegistry } from "../blocks";
import { KITS, type StyleKit } from "../theme/kits";
import type { SiteTheme } from "../theme/types";
import { createId } from "./ids";
import {
  CURRENT_SCHEMA_VERSION,
  type PageDocument,
  type ProjectDocument,
  type SectionInstance,
  type SharedSection,
} from "./types";

/** A site theme reset to a style kit. */
export function themeFromKit(kit: StyleKit, mode: SiteTheme["mode"] = "light"): SiteTheme {
  return {
    mode,
    brand: {
      logos: { light: { src: "", alt: "" }, dark: { src: "", alt: "" } },
      families: [...new Set([kit.fonts.heading, kit.fonts.body])],
      schemes: [],
      activeThemeId: "theme_default",
      themes: [
        {
          id: "theme_default",
          name: "Theme 1",
          palettes: structuredClone(kit.palettes),
          fonts: { ...kit.fonts },
        },
      ],
    },
    palettes: structuredClone(kit.palettes),
    fonts: { ...kit.fonts },
    showBadge: kit.showBadge,
    styles: structuredClone(kit.styles),
    layout: { ...kit.layout },
    kit: kit.name,
  };
}

export const DEFAULT_THEME: SiteTheme = themeFromKit(KITS[0]);

/** Variants used for a brand-new project's home page. */
export const STARTER_HOME = [
  "nav-a",
  "hero-media",
  "features-cards",
  "testimonials-a",
  "pricing-a",
  "faq-a",
  "cta-centered",
  "footer-classic",
];

/** Variants used when a new page is added. */
export const STARTER_PAGE = [
  "nav-a",
  "hero-media",
  "features-cards",
  "cta-centered",
  "footer-classic",
];

export function createSection(definition: AnyBlockDefinition): SectionInstance {
  return {
    id: createId("sec"),
    type: definition.type,
    variant: definition.variant,
    version: definition.version,
    props: getDefaultContent(definition),
  };
}

/** A page section that renders a shared component. */
export function createSharedInstance(source: SharedSection): SectionInstance {
  return {
    id: createId("sec"),
    type: source.type,
    variant: source.variant,
    version: source.version,
    props: {},
    sharedId: source.id,
  };
}

export function sharedFromSection(section: SectionInstance, name: string): SharedSection {
  return {
    id: createId("shared"),
    name,
    type: section.type,
    variant: section.variant,
    version: section.version,
    props: cloneData(section.props),
    ...(section.overrides ? { overrides: cloneData(section.overrides) } : {}),
  };
}

/**
 * A new page from starter variants. Pinned blocks (header, footer) reuse the site's shared
 * component of the same type when there is one, so new pages match the rest of the site.
 */
export function createPage(
  registry: BlockRegistry,
  {
    name,
    slug,
    variants = STARTER_PAGE,
    shared = {},
  }: { name: string; slug: string; variants?: string[]; shared?: Record<string, SharedSection> },
): PageDocument {
  const sharedByType = new Map(Object.values(shared).map((s) => [s.type, s]));
  return {
    id: createId("page"),
    name,
    slug,
    seo: { title: name, description: "" },
    sections: variants
      .map((v) => registry.get(v))
      .filter((d): d is AnyBlockDefinition => Boolean(d))
      .map((def) => {
        const source = def.placement ? sharedByType.get(def.type) : undefined;
        return source ? createSharedInstance(source) : createSection(def);
      }),
  };
}

export function createProject(registry: BlockRegistry, name = "Untitled site"): ProjectDocument {
  const now = new Date().toISOString();
  const home = createPage(registry, { name: "Home", slug: "", variants: STARTER_HOME });
  const shared: Record<string, SharedSection> = {};
  home.sections = home.sections.map((section) => {
    const def = registry.get(section.variant);
    if (!def?.placement) return section;
    const source = sharedFromSection(section, def.label);
    shared[source.id] = source;
    return { ...createSharedInstance(source), id: section.id };
  });
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: createId("proj"),
    name,
    createdAt: now,
    updatedAt: now,
    theme: structuredClone(DEFAULT_THEME),
    pages: [home],
    assets: {},
    shared,
  };
}

/**
 * Deep copy of document data. Unlike structuredClone this also accepts Immer drafts (proxies),
 * which is what commands receive inside the store.
 */
export function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Deep copy of a section with fresh ids, for duplication. */
export function cloneSection(section: SectionInstance): SectionInstance {
  return { ...cloneData(section), id: createId("sec") };
}
