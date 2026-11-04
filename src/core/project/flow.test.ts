import { registry } from "@/blocks/registry";
import { applyCommand } from "@/core/commands";
import { describe, expect, it } from "vitest";
import { createProject } from "./factory";
import { flowDepths, siteFlow } from "./flow";

function setup() {
  const project = createProject(registry);
  const run = (cmd: Parameters<typeof applyCommand>[1]) => applyCommand(project, cmd, { registry });
  run({ type: "page.add", name: "About", pageId: "about" });
  run({ type: "page.add", name: "Contact", pageId: "contact" });
  run({ type: "page.add", name: "Orphan", pageId: "orphan" });
  const home = project.pages[0];
  const hero = home.sections.find((s) => s.variant === "hero-media")!;
  run({
    type: "section.updateProps",
    sectionId: hero.id,
    props: {
      primary: { label: "About us", href: "page:about" },
      secondary: { label: "Gone", href: "page:deleted" },
    },
  });
  return { project, home, hero, run };
}

describe("site flow", () => {
  it("draws page links as edges and counts broken ones", () => {
    const { project, home, hero } = setup();
    const flow = siteFlow(project, registry);
    expect(flow.edges).toContainEqual({ from: home.id, to: "about" });
    expect(flow.brokenLinks).toBe(1);
    const section = flow.pages[0].sections.find((s) => s.id === hero.id)!;
    expect(section.links.map((l) => l.label)).toEqual(["About us", "Gone"]);
  });

  it("lists shared components once, with the pages that use them", () => {
    const { project } = setup();
    const flow = siteFlow(project, registry);
    expect(flow.shared.length).toBe(2);
    for (const s of flow.shared) expect(s.usedOn.length).toBe(project.pages.length);
    const instance = flow.pages[1].sections.find((s) => s.sharedId)!;
    expect(instance.links).toEqual([]);
  });

  it("links in shared components connect every page that uses them", () => {
    const { project, home, hero, run } = setup();
    run({ type: "shared.create", sectionId: hero.id, sharedId: "shr_hero" });
    run({ type: "shared.insert", pageId: "about", sharedId: "shr_hero" });
    run({
      type: "section.updateProps",
      sectionId: hero.id,
      props: { secondary: { label: "Contact", href: "page:contact" } },
    });
    const flow = siteFlow(project, registry);
    const source = flow.shared.find((s) => s.id === "shr_hero")!;
    expect(source.usedOn).toEqual([home.id, "about"]);
    expect(flow.edges).toContainEqual({ from: "shr_hero", to: "contact" });
    const { levels, orphans } = flowDepths(flow);
    expect(levels[0]).toEqual([home.id]);
    expect(levels[1]).toEqual(["about", "contact"]);
    expect(orphans).toEqual(["orphan"]);
  });

  it("lists block behaviours", () => {
    const { project, home, run } = setup();
    run({ type: "section.add", pageId: home.id, variant: "faq-b", sectionId: "faq" });
    const faq = siteFlow(project, registry).pages[0].sections.find((s) => s.id === "faq")!;
    expect(faq.behaviours[0].effect).toMatch(/answer/);
  });

  it("excludes hidden actions and sources and reports hidden target anchors", () => {
    const { project, hero, run } = setup();
    run({ type: "section.updateProps", sectionId: hero.id, props: { showSecondary: false } });
    expect(siteFlow(project, registry).brokenLinks).toBe(0);
    run({ type: "section.add", pageId: "about", variant: "faq-b", sectionId: "answer" });
    run({ type: "section.update", sectionId: "answer", hidden: true });
    run({
      type: "section.updateProps",
      sectionId: hero.id,
      props: { primary: { label: "Answer", href: "page:about#answer" } },
    });
    expect(siteFlow(project, registry).brokenLinks).toBe(1);
    run({ type: "section.update", sectionId: hero.id, hidden: true });
    expect(siteFlow(project, registry).brokenLinks).toBe(0);
  });

  it("projects literal routes, email, phone and missing attachment references", () => {
    const { project, home, hero, run } = setup();
    run({
      type: "section.updateProps",
      sectionId: hero.id,
      props: {
        primary: { label: "About", href: "/about" },
        secondary: { label: "Email", href: "mailto:hello@example.com" },
      },
    });
    let flow = siteFlow(project, registry);
    expect(flow.edges).toContainEqual({ from: home.id, to: "about" });
    expect(flow.pages[0].sections.find((s) => s.id === hero.id)!.links).toContainEqual(
      expect.objectContaining({ href: "mailto:hello@example.com", broken: false }),
    );
    run({
      type: "section.updateProps",
      sectionId: hero.id,
      props: {
        primary: { label: "Missing", href: "asset:missing" },
        secondary: { label: "Call", href: "tel:+123456" },
      },
    });
    flow = siteFlow(project, registry);
    expect(flow.brokenLinks).toBe(1);
    expect(flow.pages[0].sections.find((s) => s.id === hero.id)!.links).toContainEqual(
      expect.objectContaining({ href: "tel:+123456" }),
    );
  });
});
