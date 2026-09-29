import type { BlockRegistry } from "../blocks";
import { pageRef } from "../blocks/links";
import { createPage } from "./factory";
import type { PageDocument } from "./types";

export const PAGE_TEMPLATES = {
  lmsc: { label: "Construction homepage", variants: ["nav-lmsc", "hero-lmsc", "stats-lmsc", "features-lmsc-about", "features-lmsc-services", "testimonials-lmsc", "gallery-lmsc-projects", "cta-lmsc", "footer-lmsc"] },
  luxe: { label: "Studio homepage", variants: ["nav-luxe", "hero-luxe", "logos-luxe", "testimonials-luxe", "features-luxe-intro", "features-luxe-services", "features-luxe-split", "gallery-luxe-work", "pricing-luxe", "footer-luxe"] },
} as const;
export type PageTemplate = keyof typeof PAGE_TEMPLATES;

/** Templates are compositions of ordinary sections, with links bound to their actual IDs. */
export function createTemplatePage(registry: BlockRegistry, template: PageTemplate, name: string, slug: string, id?: string): PageDocument {
  const definition = PAGE_TEMPLATES[template];
  if (!definition) throw new Error("Unknown page template");
  const page = createPage(registry, { name, slug, variants: [...definition.variants] });
  if (id) page.id = id;
  const section = (variant: string) => page.sections.find(s => s.variant === variant)?.id;
  const anchors: Record<string, string | undefined> = {
    top: page.sections[0]?.id,
    about: section(template === "lmsc" ? "features-lmsc-about" : "features-luxe-intro"),
    services: section(`features-${template}-services`),
    projects: section("gallery-lmsc-projects"), work: section("gallery-luxe-work"), pricing: section("pricing-luxe"),
  };
  const rewrite = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(rewrite);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => {
      const target = key === "href" && typeof entry === "string" && entry.startsWith("#") ? anchors[entry.slice(1)] : undefined;
      return [key, target ? pageRef(page.id, target) : rewrite(entry)];
    }));
  };
  for (const item of page.sections) {
    item.props = rewrite(item.props) as Record<string, unknown>;
    // Section backgrounds preserve each composition without changing other pages' site theme.
    if (template === "luxe" || item.variant === "hero-lmsc" || item.variant === "features-lmsc-services") {
      item.overrides = { background: { color: template === "luxe" ? "#111111" : "#14201c" } };
    }
  }
  return page;
}
