import { beforeEach, expect, it } from "vitest";
import { registry } from "@/blocks/registry";
import { createProject } from "@/core/project";
import { useProjectStore } from "../store/projectStore";
import { useEditorStore } from "../store/editorStore";
import { copySelection, pasteSelection } from "./clipboard";

beforeEach(() => {
  useEditorStore.setState({ workspaceBusy: false, selection: null, toast: null });
  useProjectStore.getState().load(createProject(registry));
});

it("pastes shared content with fresh identity, detached ownership and one undo step", () => {
  const project = useProjectStore.getState().project!;
  const hero = project.pages[0].sections.find((section) => section.variant === "hero-media")!;
  useProjectStore
    .getState()
    .dispatch({ type: "shared.create", sectionId: hero.id, sharedId: "shared_hero" });
  useProjectStore
    .getState()
    .dispatch({
      type: "section.updateProps",
      sectionId: hero.id,
      props: { heading: "Shared source" },
    });
  useEditorStore.setState({
    activePageId: project.pages[0].id,
    selection: { kind: "section", id: hero.id },
  });
  copySelection();
  const before = useProjectStore.getState().project!;
  pasteSelection();
  const pasted = useProjectStore
    .getState()
    .project!.pages[0].sections.find(
      (section) => section.variant === "hero-media" && section.id !== hero.id,
    )!;
  expect(pasted.id).not.toBe(hero.id);
  expect(pasted.sharedId).toBeUndefined();
  expect(pasted.props.heading).toBe("Shared source");
  useProjectStore.getState().undo();
  expect(useProjectStore.getState().project).toEqual(before);
});
