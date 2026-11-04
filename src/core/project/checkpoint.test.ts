import { expect, it } from "vitest";
import { registry } from "@/blocks/registry";
import { createProject } from "./factory";
import { migrateProject } from "./migrate";
import { projectSchema } from "./schema";

it("migrates v4 brand choices without overwriting authored palette, typography or roles", () => {
  const project = createProject(registry);
  project.theme.palettes.light.accent = "#123456";
  project.theme.fonts = { heading: "Custom Family", body: "Inter" };
  project.theme.styles.heading = { font: "Satoshi", weight: 700 };
  const raw = JSON.parse(JSON.stringify(project));
  raw.schemaVersion = 4;
  delete raw.theme.brand;
  const migrated = migrateProject(raw, registry).project;
  expect(migrated.schemaVersion).toBe(6);
  expect(migrated.theme.palettes).toEqual(project.theme.palettes);
  expect(migrated.theme.fonts).toEqual(project.theme.fonts);
  expect(migrated.theme.styles).toEqual(project.theme.styles);
  expect(migrated.theme.brand?.families).toEqual(["Custom Family", "Inter"]);
  expect(migrated.theme.brand?.schemes).toEqual([]);
});

it("rejects malformed or duplicate page/section identities during document loading", () => {
  const project = createProject(registry);
  project.pages[0].sections[1].id = project.pages[0].sections[0].id;
  expect(projectSchema.safeParse(project).success).toBe(false);
  expect(() => migrateProject(project, registry)).toThrow();
  const malformed = createProject(registry);
  malformed.pages[0].id = "bad/page";
  expect(() => migrateProject(malformed, registry)).toThrow();
});
