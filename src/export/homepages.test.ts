import fs from "node:fs/promises";
import path from "node:path";
import { registry } from "@/blocks/registry";
import { createProject } from "@/core/project";
import { createTemplatePage } from "@/core/project/templates";
import { buildExport } from "./buildExport";
import { expect, it } from "vitest";

it.each(["lmsc", "luxe"] as const)("exports every bundled image used by %s in both targets", async template => {
  const project = createProject(registry);
  project.pages = [createTemplatePage(registry, template, "Home", "")];
  project.shared = {};
  project.theme.fonts = { heading: "Satoshi", body: "Satoshi" };
  for (const target of ["next", "vite"] as const) {
    const files = await buildExport(project, target, registry);
    const data = String(files.get("src/project.json"));
    const images = [...data.matchAll(/\/block-assets\/[^"\\]+/g)].map(match => match[0]);
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) expect(files.has(`public${image}`), image).toBe(true);
    const ids = new Set(project.pages[0].sections.map(section => section.id));
    for (const match of data.matchAll(/"href": "#([^"\\]*)"/g)) expect(ids.has(match[1]), match[1]).toBe(true);
    if (process.env.WRITE_EXPORT_FIXTURES === "1") {
      for (const [file, content] of files) {
        const destination = path.resolve(".tmp/exports", `${template}-${target}`, file);
        await fs.mkdir(path.dirname(destination), { recursive: true });
        await fs.writeFile(destination, content);
      }
    }
  }
});
