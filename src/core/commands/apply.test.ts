import { registry } from "@/blocks/registry";
import { createProject, resolveShared, type ProjectDocument } from "@/core/project";
import { describe, expect, it } from "vitest";
import { applyCommand, CommandError, type Command } from "./index";

const ctx = { registry };

function setup() {
  const project = createProject(registry);
  return { project, page: project.pages[0] };
}

function run(project: ProjectDocument, cmd: Command) {
  applyCommand(project, cmd, ctx);
  return project;
}

const variants = (project: ProjectDocument, pageIndex = 0) =>
  project.pages[pageIndex].sections.map((s) => s.variant);

describe("project commands", () => {
  it("preserves authored page targets when duplicating a page", () => {
    const { project, page } = setup();
    const hero = page.sections.find((section) => section.variant === "hero-media")!;
    const href = `page:${page.id}#${hero.id}`;
    run(project, {
      type: "section.updateProps",
      sectionId: hero.id,
      props: { primary: { label: "Original", href } },
    });
    run(project, { type: "page.duplicate", pageId: page.id, newPageId: "copy" });
    const copy = project.pages.find((item) => item.id === "copy")!;
    const copiedHero = copy.sections.find((section) => section.variant === "hero-media")!;
    expect(copiedHero.id).not.toBe(hero.id);
    expect(copiedHero.props.primary).toEqual({ label: "Original", href });
    expect(
      new Set(
        project.pages.flatMap((item) => [item.id, ...item.sections.map((section) => section.id)]),
      ).size,
    ).toBe(project.pages.reduce((count, item) => count + item.sections.length + 1, 0));
  });
  it("restarts the site from the starter template, keeping id and name", () => {
    const { project } = setup();
    const { id, name } = project;
    const starter = variants(project);
    run(project, { type: "page.add", name: "About" });
    run(project, { type: "theme.applyKit", name: "Editorial" });
    run(project, { type: "section.add", pageId: project.pages[0].id, variant: "stats-a" });

    run(project, { type: "project.reset" });
    expect(project.id).toBe(id);
    expect(project.name).toBe(name);
    expect(project.pages).toHaveLength(1);
    expect(variants(project)).toEqual(starter);
    expect(project.theme.kit).not.toBe("Editorial");
    expect(Object.keys(project.shared)).toHaveLength(2);
  });
});

describe("section commands", () => {
  it("adds a section before pinned footers by default", () => {
    const { project, page } = setup();
    run(project, { type: "section.add", pageId: page.id, variant: "stats-a" });
    const list = variants(project);
    expect(list.at(-1)).toBe("footer-classic");
    expect(list.at(-2)).toBe("stats-a");
  });

  it("clamps flow sections between the nav and footer", () => {
    const { project, page } = setup();
    run(project, { type: "section.add", pageId: page.id, variant: "stats-a", index: 0 });
    expect(variants(project)[0]).toBe("nav-a");
    expect(variants(project)[1]).toBe("stats-a");
  });

  it("swaps a unique-per-page block instead of stacking a second one", () => {
    const { project, page } = setup();
    expect(variants(project)[0]).toBe("nav-a");
    run(project, { type: "section.add", pageId: page.id, variant: "nav-b" });
    expect(variants(project)[0]).toBe("nav-b");
    expect(page.sections.filter((s) => s.type === "nav")).toHaveLength(1);
  });

  it("moves flow sections but never past pinned ones", () => {
    const { project, page } = setup();
    const hero = page.sections[1];
    run(project, { type: "section.move", sectionId: hero.id, toIndex: 99 });
    expect(variants(project).at(-1)).toBe("footer-classic");
    expect(variants(project).at(-2)).toBe(hero.variant);
    run(project, { type: "section.move", sectionId: hero.id, toIndex: 0 });
    expect(variants(project)[1]).toBe(hero.variant);
  });

  it("duplicates with a fresh id right after the original", () => {
    const { project, page } = setup();
    const hero = page.sections[1];
    run(project, { type: "section.duplicate", sectionId: hero.id, newSectionId: "copy" });
    expect(page.sections[2].id).toBe("copy");
    expect(page.sections[2].props).toEqual(hero.props);
    expect(page.sections[2].props).not.toBe(hero.props);
  });

  it("keeps compatible content when switching variants", () => {
    const { project, page } = setup();
    const features = page.sections.find((s) => s.type === "features")!;
    run(project, {
      type: "section.updateProps",
      sectionId: features.id,
      props: { heading: "Kept" },
    });
    run(project, { type: "section.setVariant", sectionId: features.id, variant: "features-c" });
    expect(features.variant).toBe("features-c");
    expect(features.props.heading).toBe("Kept");
    expect(features.props).not.toHaveProperty("items");
  });

  it("rejects switching to a variant of another type", () => {
    const { project, page } = setup();
    expect(() =>
      run(project, {
        type: "section.setVariant",
        sectionId: page.sections[1].id,
        variant: "faq-a",
      }),
    ).toThrow(CommandError);
  });

  it("drops undeclared or wrongly-typed props", () => {
    const { project, page } = setup();
    const hero = page.sections.find((s) => s.variant === "hero-media")!;
    run(project, {
      type: "section.updateProps",
      sectionId: hero.id,
      props: { heading: "Hi", evil: "<script>", layout: 42 },
    });
    expect(hero.props.heading).toBe("Hi");
    expect(hero.props).not.toHaveProperty("evil");
    expect(hero.props.layout).toBe("imageRight");
  });

  it("stores only valid background colours and clears empty overrides", () => {
    const { project, page } = setup();
    const id = page.sections[1].id;
    run(project, {
      type: "section.setOverrides",
      sectionId: id,
      overrides: { background: { color: "#ff0000", overlayColor: "red" } },
    });
    expect(page.sections[1].overrides).toEqual({ background: { color: "#ff0000" } });
    run(project, { type: "section.setOverrides", sectionId: id, overrides: {} });
    expect(page.sections[1].overrides).toBeUndefined();
  });
});

describe("page commands", () => {
  it("adds pages with unique slugs", () => {
    const { project } = setup();
    run(project, { type: "page.add", name: "About us" });
    run(project, { type: "page.add", name: "About us" });
    expect(project.pages.map((p) => p.slug)).toEqual(["", "about-us", "about-us-2"]);
  });

  it("protects the home page", () => {
    const { project, page } = setup();
    expect(() => run(project, { type: "page.remove", pageId: page.id })).toThrow(CommandError);
    expect(() => run(project, { type: "page.update", pageId: page.id, slug: "home" })).toThrow(
      CommandError,
    );
  });

  it("rejects duplicate slugs", () => {
    const { project } = setup();
    run(project, { type: "page.add", name: "About", pageId: "a" });
    run(project, { type: "page.add", name: "Team", pageId: "b" });
    expect(() => run(project, { type: "page.update", pageId: "b", slug: "about" })).toThrow(
      CommandError,
    );
  });

  it("duplicates pages with fresh section ids", () => {
    const { project, page } = setup();
    run(project, { type: "page.duplicate", pageId: page.id, newPageId: "copy" });
    const copy = project.pages[1];
    expect(copy.id).toBe("copy");
    expect(copy.slug).toBe("home-copy");
    const ids = new Set(page.sections.map((s) => s.id));
    expect(copy.sections.every((s) => !ids.has(s.id))).toBe(true);
  });
});

describe("theme commands", () => {
  it("applying a kit resets the theme but keeps the mode", () => {
    const { project } = setup();
    run(project, { type: "theme.setMode", mode: "dark" });
    run(project, { type: "theme.applyKit", name: "Editorial" });
    expect(project.theme.kit).toBe("Editorial");
    expect(project.theme.fonts.heading).toBe("Playfair Display");
    expect(project.theme.mode).toBe("dark");
    expect(() => run(project, { type: "theme.applyKit", name: "Nope" })).toThrow(CommandError);
  });

  it("switching mode keeps both palettes", () => {
    const { project } = setup();
    const { light, dark } = structuredClone(project.theme.palettes);
    run(project, { type: "theme.setMode", mode: "dark" });
    expect(project.theme.mode).toBe("dark");
    expect(project.theme.palettes).toEqual({ light, dark });
  });

  it("edits the palette of the given mode", () => {
    const { project } = setup();
    run(project, { type: "theme.update", patch: { mode: "dark", colors: { accent: "#123456" } } });
    expect(project.theme.palettes.dark.accent).toBe("#123456");
    expect(project.theme.palettes.light.accent).not.toBe("#123456");
  });

  it("sets, validates and resets element styles per role", () => {
    const { project } = setup();
    run(project, {
      type: "theme.update",
      patch: { styles: { button: { radius: 0, padding: 32 } } },
    });
    expect(project.theme.styles.button).toMatchObject({ radius: 0, padding: 32 });
    expect(() =>
      run(project, { type: "theme.update", patch: { styles: { button: { radius: 999 } } } }),
    ).toThrow(CommandError);
    expect(() =>
      run(project, { type: "theme.update", patch: { styles: { button: { notAProp: 1 } } } }),
    ).toThrow(CommandError);
    const reset = Object.fromEntries(
      Object.keys(project.theme.styles.button ?? {}).map((key) => [key, null]),
    );
    run(project, { type: "theme.update", patch: { styles: { button: reset } } });
    expect(project.theme.styles).not.toHaveProperty("button");
  });

  it("sets and resets the site layout within bounds", () => {
    const { project } = setup();
    run(project, { type: "theme.update", patch: { layout: { width: 1000, spacing: 64 } } });
    expect(project.theme.layout).toEqual({ width: 1000, spacing: 64 });
    expect(() => run(project, { type: "theme.update", patch: { layout: { width: 5 } } })).toThrow(
      CommandError,
    );
    run(project, { type: "theme.update", patch: { layout: { spacing: null } } });
    expect(project.theme.layout).toEqual({ width: 1000 });
  });

  it("rejects invalid colours", () => {
    const { project } = setup();
    expect(() =>
      run(project, { type: "theme.update", patch: { colors: { accent: "rgba(0,0,0,1)" } } }),
    ).toThrow(CommandError);
  });
});

describe("section overrides", () => {
  it("keeps only bounded values and slots the block declares", () => {
    const { project, page } = setup();
    const hero = page.sections.find((s) => s.variant === "hero-media")!;
    run(project, {
      type: "section.setOverrides",
      sectionId: hero.id,
      overrides: {
        background: { color: "#222222", overlay: 500, blur: 12, texture: "grain" } as never,
        layout: { width: 900, spaceTop: 9999 },
        slots: {
          heading: { color: "accent", size: 999 },
          primary: { padding: 40, notAProp: 1 },
          nope: { color: "accent" },
        } as never,
      },
    });
    expect(hero.overrides?.slots).toEqual({
      heading: { color: "accent" },
      primary: { padding: 40 },
    });
    expect(hero.overrides?.background).toEqual({ color: "#222222", overlay: 90, blur: 12 });
    expect(hero.overrides?.layout).toEqual({ width: 900 });
  });
});

describe("shared components", () => {
  it("new projects share the nav and footer across pages", () => {
    const { project } = setup();
    run(project, { type: "page.add", name: "About" });
    const [home, about] = project.pages;
    const sharedIds = (p: typeof home) =>
      p.sections.filter((s) => s.sharedId).map((s) => s.sharedId);
    expect(sharedIds(home).length).toBe(2);
    expect(sharedIds(about)).toEqual(sharedIds(home));
  });

  it("content edits on an instance change the source and every instance", () => {
    const { project } = setup();
    run(project, { type: "page.add", name: "About" });
    const [home, about] = project.pages;
    const nav = home.sections.find((s) => s.sharedId)!;
    run(project, { type: "section.updateProps", sectionId: nav.id, props: { logo: "Acme" } });
    const source = project.shared[nav.sharedId!];
    expect(source.props.logo).toBe("Acme");
    const other = about.sections.find((s) => s.sharedId === nav.sharedId)!;
    expect(resolveShared(other, project.shared).props.logo).toBe("Acme");
  });

  it("creates and detaches shared components; the last detach removes the component", () => {
    const { project, page } = setup();
    const hero = page.sections.find((s) => s.variant === "hero-media")!;
    run(project, { type: "shared.create", sectionId: hero.id, name: "Hero", sharedId: "shr_hero" });
    expect(hero.sharedId).toBe("shr_hero");
    expect(project.shared.shr_hero.name).toBe("Hero");

    run(project, {
      type: "shared.insert",
      pageId: page.id,
      sharedId: "shr_hero",
      sectionId: "copy",
    });
    const copy = page.sections.find((s) => s.id === "copy")!;
    expect(copy.sharedId).toBe("shr_hero");

    run(project, { type: "shared.detach", sectionId: "copy" });
    expect(copy.sharedId).toBeUndefined();
    expect(project.shared.shr_hero).toBeDefined();

    run(project, { type: "shared.detach", sectionId: hero.id });
    expect(project.shared.shr_hero).toBeUndefined();
    expect(hero.sharedId).toBeUndefined();
    expect(hero.variant).toBe("hero-media");
  });

  it("making shared and detaching repeatedly never piles up components", () => {
    const { project, page } = setup();
    const hero = page.sections.find((s) => s.variant === "hero-media")!;
    const before = Object.keys(project.shared).length;
    for (let i = 0; i < 5; i++) {
      run(project, { type: "shared.create", sectionId: hero.id });
      run(project, { type: "shared.detach", sectionId: hero.id });
    }
    expect(Object.keys(project.shared).length).toBe(before);
  });
});

describe("assets", () => {
  const asset = {
    id: "img_1",
    type: "image" as const,
    filename: "a.png",
    mimeType: "image/png" as const,
    width: 1,
    height: 1,
    alt: "",
    src: "data:image/png;base64,iVBORw0KGgo=",
  };

  it("adds images and updates their description", () => {
    const { project, page } = setup();
    run(project, { type: "asset.add", asset });
    const hero = page.sections.find((s) => s.variant === "hero-media")!;
    run(project, {
      type: "section.updateProps",
      sectionId: hero.id,
      props: { image: { src: "asset:img_1", alt: "" } },
    });
    run(project, { type: "asset.update", assetId: "img_1", alt: "A photo" });
    expect(project.assets.img_1).toMatchObject({ alt: "A photo" });
  });
});
