import fs from "node:fs/promises";
import path from "node:path";
import { registry } from "@/blocks/registry";
import { createProject } from "@/core/project";
import { buildExport } from "./buildExport";
import { expect, it } from "vitest";

it("writes representative starter exports for both targets", async () => {
  const project = createProject(registry);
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
