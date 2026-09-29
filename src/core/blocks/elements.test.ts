import { describe, expect, it } from "vitest";
import { registry } from "@/blocks/registry";
import { keyedItems, validateElements } from "./elements";
import { applyCommand } from "../commands";
import { createProject } from "../project/factory";

describe("element contract", () => {
  it("rejects invalid content bindings and visibility fields", () => {
    const def = registry.get("hero-lmsc")!;
    expect(() => validateElements({ ...def, design: { slots: { test: { label: "Test", role: "body", fields: ["missing"] } } } })).toThrow("unknown content field");
    expect(() => validateElements({ ...def, design: { slots: { test: { label: "Test", role: "body", visibility: "heading" } } } })).toThrow("boolean");
  });
  it("repairs duplicate item keys without mutating source items", () => {
    const original = [{ _key: "same" }, { _key: "same" }, {}];
    const result = keyedItems(original);
    expect(new Set(result.map(i => i._key)).size).toBe(3);
    expect(original[1]._key).toBe("same");
  });
  it("visibility is ordinary undoable content, not arbitrary CSS", () => {
    const project = createProject(registry);
    const hero = project.pages[0].sections[1];
    applyCommand(project, { type: "section.setVariant", sectionId: hero.id, variant: "hero-lmsc" }, { registry });
    applyCommand(project, { type: "section.updateProps", sectionId: hero.id, props: { showBody: false } }, { registry });
    expect(hero.props.showBody).toBe(false);
    expect(hero.overrides?.slots?.body).toBeUndefined();
  });
});
