import { registry } from "@/blocks/registry";
import { applyCommand } from "../commands";
import { createProject } from "./factory";
import { siteFlow } from "./flow";
import { migrateProject } from "./migrate";
import { createTemplatePage, PAGE_TEMPLATES } from "./templates";
import { describe, expect, it } from "vitest";

describe("homepage compositions", () => {
  it.each(["lmsc", "luxe"] as const)("%s is made from supported blocks with valid internal links", template => {
    const project = createProject(registry);
    applyCommand(project, { type: "page.add", name: "Example", pageId: "example", template }, { registry });
    const page = project.pages[1];
    expect(page.sections.map(s => s.variant)).toEqual(PAGE_TEMPLATES[template].variants);
    expect(page.sections.every(s => registry.get(s.variant)?.status === "stable")).toBe(true);
    expect(siteFlow(project, registry).brokenLinks).toBe(0);
    expect(migrateProject(project, registry).warnings).toEqual([]);
  });
  it("upgrades v3 repeaters with stable identities that survive reorder and reload", () => {
    const project = createProject(registry);
    const cards = project.pages[0].sections.find(s => s.variant === "features-cards")!;
    cards.props.items = [{ title: "A", description: "First" }, { title: "B", description: "Second" }];
    const upgraded = migrateProject({ ...project, schemaVersion: 3 }, registry).project;
    const section = upgraded.pages[0].sections.find(s => s.id === cards.id)!;
    const items = section.props.items as Record<string, unknown>[];
    expect(items[0]._key).toBeTruthy();
    expect(items[1]._key).not.toBe(items[0]._key);
    applyCommand(upgraded, { type: "section.updateProps", sectionId: section.id, props: { items: [...items].reverse() } }, { registry });
    expect((section.props.items as Record<string, unknown>[])[1]._key).toBe(items[0]._key);
    expect(migrateProject(upgraded, registry).project).toEqual(upgraded);
  });
  it("keeps existing legacy documents renderable", () => {
    const page = createTemplatePage(registry, "lmsc", "Test", "");
    expect(page.sections.length).toBe(9);
    const project = createProject(registry);
    applyCommand(project, { type: "section.setVariant", sectionId: project.pages[0].sections[1].id, variant: "hero-a" }, { registry });
    expect(migrateProject(project, registry).warnings).toEqual([]);
  });
});
