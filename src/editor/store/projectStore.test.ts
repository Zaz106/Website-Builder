import { registry } from "@/blocks/registry";
import { createProject } from "@/core/project";
import { beforeEach, describe, expect, it } from "vitest";
import { useProjectStore } from "./projectStore";
import type { Command } from "@/core/commands";

const store = () => useProjectStore.getState();
const heroId = () => store().project!.pages[0].sections[1].id;

describe("project store history", () => {
  beforeEach(() => store().load(createProject(registry)));

  it("rejects malformed runtime commands atomically at normal dispatch", () => {
    const before = store().project;
    expect(
      store().dispatch([
        { type: "project.rename", name: "Discarded" },
        { type: "page.add", name: "Bad", pageId: "bad/id" } as Command,
      ]),
    ).toBe(false);
    expect(store().project).toBe(before);
    expect(store().past).toHaveLength(0);
    expect(
      store().dispatch({
        type: "section.updateProps",
        sectionId: heroId(),
        props: null,
      } as unknown as Command),
    ).toBe(false);
    expect(store().dispatch({ type: "project.reset" })).toBe(true);
  });

  it("undoes and redoes a command", () => {
    const before = store().project;
    store().dispatch({ type: "project.rename", name: "Renamed" });
    expect(store().project!.name).toBe("Renamed");
    store().undo();
    expect(store().project).toEqual(before);
    store().redo();
    expect(store().project!.name).toBe("Renamed");
  });

  it("coalesces rapid edits with the same key into one step", () => {
    const id = heroId();
    for (const heading of ["H", "He", "Hel", "Hello"]) {
      store().dispatch(
        { type: "section.updateProps", sectionId: id, props: { heading } },
        { coalesceKey: `${id}:heading` },
      );
    }
    expect(store().past).toHaveLength(1);
    store().undo();
    expect(store().project!.pages[0].sections[1].props.heading).not.toMatch(/^H/);
  });

  it("applies a batch as one step and rejects it atomically", () => {
    const id = heroId();
    const ok = store().dispatch([
      { type: "section.updateProps", sectionId: id, props: { heading: "A" } },
      { type: "project.rename", name: "B" },
    ]);
    expect(ok).toBe(true);
    expect(store().past).toHaveLength(1);

    const before = store().project;
    const failed = store().dispatch([
      { type: "project.rename", name: "C" },
      { type: "section.remove", sectionId: "nope" },
    ]);
    expect(failed).toBe(false);
    expect(store().project).toBe(before);
    expect(store().lastError).toMatch(/not found/);
  });

  it("duplicates sections and pages inside the Immer draft", () => {
    const page = store().project!.pages[0];
    expect(store().dispatch({ type: "section.duplicate", sectionId: heroId() })).toBe(true);
    expect(store().dispatch({ type: "page.duplicate", pageId: page.id })).toBe(true);
    const [home, copy] = store().project!.pages;
    expect(home.sections).toHaveLength(page.sections.length + 1);
    expect(copy.sections.map((s) => s.variant)).toEqual(home.sections.map((s) => s.variant));
    expect(new Set([...home.sections, ...copy.sections].map((s) => s.id)).size).toBe(
      home.sections.length * 2,
    );
  });

  it("clears redo after a new command", () => {
    store().dispatch({ type: "project.rename", name: "One" });
    store().undo();
    store().dispatch({ type: "project.rename", name: "Two" });
    expect(store().future).toHaveLength(0);
  });
});
