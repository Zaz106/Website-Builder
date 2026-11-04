import { describe, expect, it } from "vitest";
import { registry } from "@/blocks/registry";
import { createProject, resolveShared } from "@/core/project";
import { useProjectStore } from "../store/projectStore";
import { inlineCommand, inlineField } from "./inlineText";

const setup = () => {
  const project = createProject(registry);
  const hero = project.pages[0].sections.find((s) => s.variant === "hero-media")!;
  const target = { sectionId: hero.id, slot: "heading" };
  return { project, hero, target };
};

describe("canvas text commands", () => {
  it("updates shared content through normal commands and undoes coherently", () => {
    const { project, hero, target } = setup();
    const store = useProjectStore;
    store.getState().load(project);
    store
      .getState()
      .dispatch({ type: "shared.create", sectionId: hero.id, sharedId: "shared_hero" });
    const initial = inlineField(store.getState().project!, target)!;
    const before = store.getState().project;
    const command = inlineCommand(before!, target, initial, "Shared heading");
    expect(command).not.toBeNull();
    expect(store.getState().dispatch(command!)).toBe(true);
    const next = store.getState().project!;
    expect(
      resolveShared(
        next.pages[0].sections.find((s) => s.id === hero.id)!,
        next.shared,
      ).props.heading,
    ).toBe("Shared heading");
    store.getState().undo();
    expect(store.getState().project).toEqual(before);
  });

  it("uses stable repeater keys after reorder and preserves other items", () => {
    const { project } = setup();
    const section = project.pages[0].sections.find((s) => s.variant === "features-cards")!;
    const items = section.props.items as Record<string, unknown>[];
    const target = { sectionId: section.id, slot: "cardTitle", itemKey: String(items[0]._key) };
    const initial = inlineField(project, target)!;
    expect(initial).not.toBeNull();
    section.props.items = [...items].reverse();
    const command = inlineCommand(project, target, initial, "Edited first item");
    expect(command?.type).toBe("section.updateProps");
    if (command?.type !== "section.updateProps") throw new Error("No update");
    const next = command.props.items as Record<string, unknown>[];
    expect(next.find((item) => item._key === target.itemKey)?.title).toBe("Edited first item");
    expect(next[0]).toEqual(items.at(-1));
    section.props.items = items.slice(1);
    expect(inlineCommand(project, target, initial, "Lost item")).toBeNull();
  });

  it("preserves a link destination when its label changes", () => {
    const { project, hero } = setup();
    const target = { sectionId: hero.id, slot: "primary" };
    const initial = inlineField(project, target)!;
    const command = inlineCommand(project, target, initial, "New label");
    if (command?.type !== "section.updateProps") throw new Error("No update");
    expect(command.props.primary).toEqual({
      ...(hero.props.primary as object),
      label: "New label",
    });
  });

  it("rejects stale edits and undeclared or non-text bindings", () => {
    const { project, hero, target } = setup();
    const initial = inlineField(project, target)!;
    hero.props.heading = "Changed elsewhere";
    expect(inlineCommand(project, target, initial, "Stale edit")).toBeNull();
    expect(inlineField(project, { ...target, slot: "media" })).toBeNull();
    expect(inlineField(project, { ...target, slot: "unknown" })).toBeNull();
  });
});
