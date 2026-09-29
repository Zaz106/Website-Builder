import { registry } from "@/blocks/registry";
import { findKit } from "@/core/theme";
import { describe, expect, it } from "vitest";
import { createProject } from "./factory";
import { CURRENT_SCHEMA_VERSION } from "./types";
import { convertLegacyState, type LegacyState } from "./legacy";
import { migrateProject, ProjectLoadError } from "./migrate";
import { projectSchema } from "./schema";

const legacy: LegacyState = {
  globalStyles: {
    colors: { primary: "#111111", secondary: "#aaaaaa", paragraph: "#666666", accent: "#ff5500" },
    borderRadius: "soft",
    buttonStyle: "filled",
    theme: "dark",
    fonts: { heading: "Inter", body: "Lora" },
    showBadge: false,
    activePresetName: "Minimal",
  },
  pageSections: {
    "1": [
      { id: "nav", title: "Navigation", isVisible: true, designVariant: "nav-b" },
      { id: "hero", title: "Hero", isVisible: true },
      {
        id: "features-123",
        title: "Feature Section 2",
        isVisible: true,
        designVariant: "features-c",
      },
      { id: "faq", title: "FAQ", isVisible: false },
      { id: "cta", title: "My call to action", isVisible: false, designVariant: "cta-bold" },
    ],
    "2": [{ id: "hero", title: "Hero", isVisible: true }],
  },
  sectionContent: {
    hero: { heading: "Legacy heading", notAField: "x" },
    cta: { heading: "Hidden but edited" },
  },
};

describe("legacy conversion", () => {
  const { project } = migrateProject(legacy, registry);

  it("produces a v1 document that migrates to a valid current one", () => {
    expect(convertLegacyState(legacy, registry).schemaVersion).toBe(1);
    expect(project.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(projectSchema.safeParse(project).success).toBe(true);
  });

  it("maps theme fields", () => {
    expect(project.theme.mode).toBe("dark");
    expect(project.theme.palettes.dark.accent).toBe("#ff5500");
    // The other mode's palette comes from the matching style kit.
    expect(project.theme.palettes.light).toEqual(findKit("Minimal")!.palettes.light);
    expect(project.theme.fonts).toEqual({ heading: "Inter", body: "Lora" });
    expect(project.theme.styles.button).toEqual({ radius: 8 });
  });

  it("creates pages with a home page first", () => {
    expect(project.pages.map((p) => p.slug)).toEqual(["", "page-2"]);
  });

  it("resolves types from ids, keeps variants, drops empty hidden sections", () => {
    const home = project.pages[0];
    expect(home.sections.map((s) => s.variant)).toEqual([
      "nav-b",
      "hero-a",
      "features-c",
      "cta-bold",
    ]);
    expect(home.sections[3].hidden).toBe(true);
    expect(home.sections[3].name).toBe("My call to action");
    expect(home.sections[2].name).toBeUndefined();
  });

  it("copies content per page and strips unknown keys", () => {
    const [home, second] = project.pages;
    expect(home.sections[1].props.heading).toBe("Legacy heading");
    expect(home.sections[1].props).not.toHaveProperty("notAField");
    expect(second.sections[0].props.heading).toBe("Legacy heading");
    expect(second.sections[0].props).not.toBe(home.sections[1].props);
  });

  it("turns the navigation into a shared component", () => {
    const nav = project.pages[0].sections[0];
    expect(nav.sharedId).toBeDefined();
    expect(project.shared[nav.sharedId!].variant).toBe("nav-b");
  });
});

describe("v1 → v2 migration", () => {
  const v1 = () => {
    const doc = migrateProject(legacy, registry).project;
    const page = (id: string, slug: string, sections: unknown[]) => ({
      id,
      name: id,
      slug,
      seo: { title: "", description: "" },
      sections,
    });
    const nav = (id: string, logo: string) => ({
      id,
      type: "nav",
      variant: "nav-a",
      version: 1,
      props: { logo, links: "Home, About" },
    });
    const hero = {
      id: "hero",
      type: "hero",
      variant: "hero-media",
      version: 1,
      props: { primary: { label: "About us", href: "/about" }, secondary: { label: "X", href: "/nope" } },
    };
    return {
      schemaVersion: 1,
      id: doc.id,
      name: "Old",
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      theme: {
        colors: { primary: "#111111", secondary: "#222222", paragraph: "#333333", accent: "#ff0000" },
        mode: "light",
        borderRadius: "sharp",
        buttonStyle: "outlined",
        fonts: { heading: "Inter", body: "Inter" },
        showBadge: true,
      },
      pages: [
        page("home", "", [nav("n1", "Acme"), hero]),
        page("about", "about", [nav("n2", "Acme")]),
        page("contact", "contact", [nav("n3", "Different")]),
      ],
      assets: {},
    };
  };

  it("converts the theme to palettes and element styles", () => {
    const { project } = migrateProject(v1(), registry);
    expect(project.theme.palettes.light.accent).toBe("#ff0000");
    expect(project.theme.palettes.dark.accent).toBe("#ff0000");
    expect(project.theme.palettes.dark.primary).not.toBe("#111111");
    expect(project.theme.styles.button).toEqual({ radius: 0 });
  });

  it("turns internal paths into page references and leaves unknown ones", () => {
    const { project } = migrateProject(v1(), registry);
    const hero = project.pages[0].sections.find((s) => s.id === "hero")!;
    expect((hero.props.primary as { href: string }).href).toBe("page:about");
    expect((hero.props.secondary as { href: string }).href).toBe("/nope");
  });

  it("shares the most common header and keeps differing copies detached", () => {
    const { project } = migrateProject(v1(), registry);
    const [home, about, contact] = project.pages;
    const id = home.sections[0].sharedId!;
    expect(id).toBeDefined();
    expect(about.sections[0].sharedId).toBe(id);
    expect(contact.sections[0].sharedId).toBeUndefined();
    expect(project.shared[id].props.logo).toBe("Acme");
    expect(contact.sections[0].props.logo).toBe("Different");
  });
});

describe("v2 → v3 migration", () => {
  const v2 = () => {
    const doc = createProject(registry) as unknown as Record<string, unknown>;
    const pages = structuredClone(doc.pages) as { sections: Record<string, unknown>[] }[];
    const hero = pages[0].sections.find((s) => s.variant === "hero-media")!;
    hero.overrides = {
      mode: "dark",
      colors: { primary: "#ff00ff" },
      style: { spaceTop: "compact", buttonRadius: 4 },
      background: { surface: "muted", texture: "grain", blur: "soft", overlay: 40, image: "https://x.com/a.jpg" },
    };
    const cta = pages[0].sections.find((s) => s.type === "cta")!;
    cta.overrides = { background: { surface: "accent" } };
    return {
      ...doc,
      schemaVersion: 2,
      pages,
      library: { sv_1: { id: "sv_1" } },
      theme: {
        mode: "light",
        palettes: {
          light: { primary: "#111111", secondary: "#222222", paragraph: "#333333", accent: "#6C5CE7" },
          dark: { primary: "#eeeeee", secondary: "#dddddd", paragraph: "#cccccc", accent: "#6c5ce7" },
        },
        surfaces: {
          light: { base: "#fafafa", raised: "#f0f0f0", muted: "#e5e5e5" },
          dark: { base: "#101010", raised: "#181818", muted: "#202020" },
        },
        fonts: { heading: "Inter", body: "Inter" },
        showBadge: true,
        tokens: { buttonVariant: "outlined", buttonRadius: 12, contentWidth: "narrow", density: "compact" },
        kit: "Bold",
      },
    };
  };

  it("moves surfaces into the palette, replaces the purple accent and tokens", () => {
    const { project } = migrateProject(v2(), registry);
    expect(projectSchema.safeParse(project).success).toBe(true);
    expect(project.theme.palettes.light).toMatchObject({ accent: "#2563eb", background: "#fafafa" });
    expect(project.theme.palettes.dark).toMatchObject({ accent: "#60a5fa", background: "#101010" });
    expect(project.theme.styles).toEqual({ button: { radius: 12 } });
    expect(project.theme.layout).toEqual({ width: 960, spacing: 80 });
    expect(project.theme.kit).toBeUndefined();
    expect(project).not.toHaveProperty("library");
  });

  it("turns section mode, surfaces and textures into a plain background colour", () => {
    const { project } = migrateProject(v2(), registry);
    const hero = project.pages[0].sections.find((s) => s.variant === "hero-media")!;
    expect(hero.overrides?.background).toEqual({
      color: "#202020",
      image: "https://x.com/a.jpg",
      overlay: 40,
      overlayColor: "#000000",
      blur: 8,
    });
    expect(hero.overrides?.layout).toEqual({ spaceTop: 80 });
    expect(hero.overrides?.slots).toEqual({ heading: { color: "#ff00ff" } });
    const cta = project.pages[0].sections.find((s) => s.type === "cta")!;
    expect(cta.overrides?.background).toEqual({ color: "#2563eb" });
  });
});

describe("migrateProject", () => {
  it("accepts a current document unchanged", () => {
    const project = createProject(registry);
    const { project: loaded, warnings } = migrateProject(structuredClone(project), registry);
    expect(loaded).toEqual(project);
    expect(warnings).toEqual([]);
  });

  it("converts legacy state", () => {
    const { project, warnings } = migrateProject(legacy, registry);
    expect(project.pages).toHaveLength(2);
    expect(warnings[0]).toMatch(/original builder/);
  });

  it("warns about unknown blocks without failing", () => {
    const project = createProject(registry);
    project.pages[0].sections[1].variant = "gone-a";
    const { warnings } = migrateProject(project, registry);
    expect(warnings).toContain('Block "gone-a" is no longer available.');
  });

  it("rejects garbage and newer schema versions", () => {
    expect(() => migrateProject("nope", registry)).toThrow(ProjectLoadError);
    expect(() =>
      migrateProject({ ...createProject(registry), schemaVersion: 99 }, registry),
    ).toThrow(/newer version/);
  });

  it("rejects documents without a home page", () => {
    const project = createProject(registry);
    project.pages[0].slug = "home";
    expect(() => migrateProject(project, registry)).toThrow(/home page/);
  });
});
