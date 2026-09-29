import { registry } from "@/blocks/registry";
import { applyCommand } from "@/core/commands";
import { createProject } from "@/core/project";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildExport } from "./buildExport";
import { EXPORT_VERSIONS } from "./versions";

function sampleProject() {
  const project = createProject(registry, "Acme Studio");
  applyCommand(project, { type: "page.add", name: "About", pageId: "about" }, { registry });
  // Satoshi is self-hosted, so the export has to ship its files.
  applyCommand(
    project,
    { type: "theme.update", patch: { fonts: { heading: "Satoshi" } } },
    { registry },
  );
  return project;
}

const text = (v: Buffer | string | undefined) =>
  typeof v === "string" ? v : (v?.toString("utf8") ?? "");

describe("buildExport", () => {
  it.each(["next", "vite"] as const)(
    "%s export contains the app, renderer and used blocks",
    async (target) => {
      const project = sampleProject();
      const files = await buildExport(project, target, registry);
      const names = [...files.keys()];

      expect(names).toContain("package.json");
      expect(names).toContain("src/project.json");
      expect(names).toContain("src/blocks/registry.ts");
      expect(names).toContain("src/renderer/PageRenderer.tsx");
      expect(names).toContain("src/renderer/site-base.css");
      expect(names).toContain("src/core/project/types.ts");
      expect(names).toContain("src/blocks/hero/hero-media/HeroMedia.tsx");
      expect(names).toContain("public/fonts/Satoshi-Regular.otf");
      expect(names.some((n) => n.startsWith("src/blocks/gallery/"))).toBe(false);
      expect(names.some((n) => n.startsWith("src/editor/") || n.startsWith("src/export/"))).toBe(
        false,
      );
      expect(names.some((n) => n.endsWith(".test.ts"))).toBe(false);

      if (target === "next") {
        expect(names).toContain("src/app/page.tsx");
        expect(names).toContain("src/app/[slug]/page.tsx");
      } else {
        expect(names).toContain("index.html");
        expect(names).toContain("src/main.tsx");
      }

      const registrySource = text(files.get("src/blocks/registry.ts"));
      for (const variant of new Set(
        project.pages.flatMap((p) => p.sections.map((s) => s.variant)),
      )) {
        expect(registrySource).toContain(`/${variant}"`);
      }
    },
  );

  it("omits hidden sections and bakes in resolved props", async () => {
    const project = sampleProject();
    const hidden = project.pages[0].sections[2];
    hidden.hidden = true;
    project.pages[0].sections[1].props = {};
    const files = await buildExport(project, "next", registry);
    const exported = JSON.parse(text(files.get("src/project.json")));
    expect(exported.pages[0].sections.map((s: { id: string }) => s.id)).not.toContain(hidden.id);
    expect(exported.pages[0].sections[1].props.heading).toBeTruthy();
  });

  it("writes referenced uploads as files and points the content at them", async () => {
    const project = sampleProject();
    const png =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
    const asset = (id: string) => ({
      id,
      type: "image" as const,
      filename: "photo.png",
      mimeType: "image/png",
      width: 1,
      height: 1,
      alt: "",
      src: `data:image/png;base64,${png}`,
    });
    project.assets = { img_used: asset("img_used"), img_unused: asset("img_unused") };
    const hero = project.pages[0].sections.find((s) => s.variant === "hero-media")!;
    hero.props = { ...hero.props, image: { src: "asset:img_used", alt: "Team" } };

    const files = await buildExport(project, "vite", registry);
    expect(files.has("public/assets/img_used.png")).toBe(true);
    expect(files.has("public/assets/img_unused.png")).toBe(false);

    const exported = JSON.parse(text(files.get("src/project.json")));
    const exportedHero = exported.pages[0].sections.find((s: { id: string }) => s.id === hero.id);
    expect(exportedHero.props.image.src).toBe("/assets/img_used.png");
    expect(Object.keys(exported.assets)).toEqual(["img_used"]);
    expect(JSON.stringify(exported)).not.toContain("base64");
  });

  it("inlines shared components and turns page references into paths", async () => {
    const project = sampleProject();
    const hero = project.pages[0].sections.find((s) => s.variant === "hero-media")!;
    applyCommand(
      project,
      {
        type: "section.updateProps",
        sectionId: hero.id,
        props: { primary: { label: "About", href: "page:about" } },
      },
      { registry },
    );
    const files = await buildExport(project, "next", registry);
    const exported = JSON.parse(text(files.get("src/project.json")));
    expect(exported.shared).toEqual({});
    const sections = exported.pages.flatMap((p: { sections: object[] }) => p.sections);
    expect(sections.some((s: { sharedId?: string }) => s.sharedId)).toBe(false);
    const nav = exported.pages[1].sections[0];
    expect(nav.type).toBe("nav");
    expect(nav.props.brand).toBeTruthy();
    const exportedHero = exported.pages[0].sections.find((s: { id: string }) => s.id === hero.id);
    expect(exportedHero.props.primary.href).toBe("/about");
  });

  it("only interactive blocks ship as client components", async () => {
    const project = sampleProject();
    applyCommand(
      project,
      { type: "section.add", pageId: project.pages[0].id, variant: "faq-b" },
      { registry },
    );
    const files = await buildExport(project, "next", registry);
    for (const [name, content] of files) {
      const match = /^src\/blocks\/[^/]+\/([^/]+)\/[^/]+\.tsx$/.exec(name);
      if (!match) continue;
      const interactive = registry.get(match[1])?.runtime === "interactive";
      expect(text(content).startsWith('"use client"'), name).toBe(interactive);
    }
  });

  it("skips the [slug] route when there is only a home page", async () => {
    const files = await buildExport(createProject(registry), "next", registry);
    expect(files.has("src/app/[slug]/page.tsx")).toBe(false);
  });

  it("copied source never imports editor-only code", async () => {
    const files = await buildExport(sampleProject(), "vite", registry);
    for (const [name, content] of files) {
      if (!/^src\/(core|renderer|blocks)\/.*\.tsx?$/.test(name)) continue;
      const source = text(content);
      expect(source, name).not.toMatch(
        /from ["'](@\/editor|@\/export|zod|zustand|immer|next(\/|["']))/,
      );
    }
  });
});

describe("export versions", () => {
  it("match this repo's package.json", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8"));
    expect(EXPORT_VERSIONS.react).toBe(pkg.dependencies.react);
    expect(EXPORT_VERSIONS["react-dom"]).toBe(pkg.dependencies["react-dom"]);
    expect(EXPORT_VERSIONS.next).toBe(pkg.dependencies.next);
    expect(EXPORT_VERSIONS.typescript).toBe(pkg.devDependencies.typescript);
  });
});
