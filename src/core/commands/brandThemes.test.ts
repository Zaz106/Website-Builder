import { expect, it } from "vitest";
import { registry } from "@/blocks/registry";
import { createProject, migrateProject } from "@/core/project";
import { applyCommand } from "./index";

it("theme switching preserves edited palettes and fonts without changing component styles", () => {
  const project = createProject(registry);
  const beforeStyles = structuredClone(project.theme.styles);
  const beforeLayout = structuredClone(project.theme.layout);
  const brand = project.theme.brand!;
  const originalId = brand.activeThemeId!;
  const alternative = {
    id: "theme_alternative",
    name: "Alternative",
    palettes: structuredClone(project.theme.palettes),
    fonts: { heading: "Inter", body: "Inter" },
  };
  alternative.palettes.light.accent = "#cc3344";
  applyCommand(
    project,
    {
      type: "theme.brand",
      brand: { ...brand, themes: [...brand.themes!, alternative], activeThemeId: alternative.id },
    },
    { registry },
  );
  expect(project.theme.palettes.light.accent).toBe("#cc3344");
  expect(project.theme.fonts.heading).toBe("Inter");
  applyCommand(
    project,
    { type: "theme.update", patch: { colors: { accent: "#117755" }, fonts: { body: "Lato" } } },
    { registry },
  );
  applyCommand(
    project,
    { type: "theme.brand", brand: { ...project.theme.brand!, activeThemeId: originalId } },
    { registry },
  );
  expect(project.theme.palettes.light.accent).toBe(brand.themes![0].palettes.light.accent);
  applyCommand(
    project,
    { type: "theme.brand", brand: { ...project.theme.brand!, activeThemeId: alternative.id } },
    { registry },
  );
  expect(project.theme.palettes.light.accent).toBe("#117755");
  expect(project.theme.fonts.body).toBe("Lato");
  expect(project.theme.styles).toEqual(beforeStyles);
  expect(project.theme.layout).toEqual(beforeLayout);
  const loaded = migrateProject(JSON.parse(JSON.stringify(project)), registry).project;
  expect(loaded.theme).toEqual(project.theme);
});

it("v5 migration snapshots the authored theme while retaining logos, families and schemes", () => {
  const project = createProject(registry);
  project.theme.palettes.dark.accent = "#aabbcc";
  project.theme.fonts.heading = "Custom Family";
  project.theme.brand!.logos.light = { src: "https://example.com/logo.svg", alt: "Logo" };
  project.theme.brand!.schemes = [
    { id: "scheme_custom", name: "Custom", palettes: structuredClone(project.theme.palettes) },
  ];
  const raw = JSON.parse(JSON.stringify(project));
  raw.schemaVersion = 5;
  delete raw.theme.brand.themes;
  delete raw.theme.brand.activeThemeId;
  const loaded = migrateProject(raw, registry).project;
  expect(loaded.theme.brand!.themes![0].palettes).toEqual(project.theme.palettes);
  expect(loaded.theme.brand!.themes![0].fonts).toEqual(project.theme.fonts);
  expect(loaded.theme.brand!.logos).toEqual(project.theme.brand!.logos);
  expect(loaded.theme.brand!.schemes).toEqual(project.theme.brand!.schemes);
});

it("rejects theme identities that are duplicated or point to a missing active theme", () => {
  const project = createProject(registry);
  const brand = project.theme.brand!;
  expect(() =>
    applyCommand(
      project,
      { type: "theme.brand", brand: { ...brand, activeThemeId: "missing" } },
      { registry },
    ),
  ).toThrow();
  expect(() =>
    applyCommand(
      project,
      { type: "theme.brand", brand: { ...brand, themes: [...brand.themes!, ...brand.themes!] } },
      { registry },
    ),
  ).toThrow();
});
