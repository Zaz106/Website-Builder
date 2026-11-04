import fs from "node:fs/promises";
import path from "node:path";
import { registry } from "@/blocks/registry";
import { createProject } from "@/core/project";
import { applyCommand } from "@/core/commands";
import { buildExport } from "./buildExport";
import { expect, it } from "vitest";

it("writes representative starter exports for both targets", async () => {
  const project = createProject(registry);
  const run = (command: Parameters<typeof applyCommand>[1]) =>
    applyCommand(project, command, { registry });
  run({ type: "page.add", pageId: "about", name: "About" });
  run({ type: "section.add", pageId: "about", variant: "hero-media", sectionId: "about-hero" });
  run({ type: "section.add", pageId: "about", sectionId: "about-faq", variant: "faq-b" });
  const hero = project.pages[0].sections.find((section) => section.variant === "hero-media")!;
  run({
    type: "section.updateProps",
    sectionId: "about-hero",
    props: { primary: { label: "Return home", href: `page:${project.pages[0].id}#${hero.id}` } },
  });
  run({
    type: "section.updateProps",
    sectionId: hero.id,
    props: {
      primary: { label: "Read the questions", href: "page:about#about-faq" },
      secondary: {
        label: "Open questions in a new tab",
        href: "page:about#about-faq",
        newTab: true,
      },
    },
  });
  project.theme.fonts = { heading: "Satoshi", body: "Satoshi" };
  for (const target of ["next", "vite"] as const) {
    const files = await buildExport(project, target, registry);
    expect(files.has("src/project.json")).toBe(true);
    if (process.env.WRITE_EXPORT_FIXTURES === "1") {
      for (const [file, content] of files) {
        const destination = path.resolve(".tmp/exports", `starter-${target}`, file);
        await fs.mkdir(path.dirname(destination), { recursive: true });
        await fs.writeFile(destination, content);
      }
    }
  }
});
