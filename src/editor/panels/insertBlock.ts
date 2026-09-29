import type { AnyBlockDefinition } from "@/core/blocks";
import { createId, type PageDocument } from "@/core/project";
import { useEditorStore } from "../store/editorStore";
import { dispatch } from "../store/projectStore";

/** The section a block would replace instead of being added (page already at `maxPerPage`). */
export function replacementTarget(page: PageDocument, definition: AnyBlockDefinition) {
  if (definition.maxPerPage === undefined) return null;
  const sameType = page.sections.filter((s) => s.type === definition.type);
  if (sameType.length < definition.maxPerPage) return null;
  const { selection } = useEditorStore.getState();
  return sameType.find((s) => selection?.kind === "section" && s.id === selection.id) ?? sameType[0];
}

/** Index just after the selected section, or undefined for the end of the page's flow. */
export function insertionIndex(page: PageDocument) {
  const { selection } = useEditorStore.getState();
  const index =
    selection?.kind === "section" ? page.sections.findIndex((s) => s.id === selection.id) : -1;
  return index === -1 ? undefined : index + 1;
}

/** Adds an instance of a shared component and selects it. */
export function insertShared(page: PageDocument, sharedId: string) {
  const sectionId = createId("sec");
  const index = insertionIndex(page);
  const ok = dispatch({ type: "shared.insert", pageId: page.id, sharedId, index, sectionId });
  if (ok) useEditorStore.getState().select({ kind: "section", id: sectionId }, { reveal: true });
  return ok;
}

/**
 * Adds a block after the selected section (or at the end of the page's flow). Blocks limited per
 * page, like navigation and footers, swap the existing one's layout instead of failing.
 */
export function insertBlock(page: PageDocument, definition: AnyBlockDefinition) {
  const { selection, select } = useEditorStore.getState();
  const target = replacementTarget(page, definition);
  if (target) {
    if (target.variant === definition.variant) {
      select({ kind: "section", id: target.id }, { reveal: true });
      return true;
    }
    const ok = dispatch({ type: "section.setVariant", sectionId: target.id, variant: definition.variant });
    if (ok) select({ kind: "section", id: target.id }, { reveal: true });
    return ok;
  }

  const selectedIndex =
    selection?.kind === "section" ? page.sections.findIndex((s) => s.id === selection.id) : -1;
  const sectionId = createId("sec");
  const ok = dispatch({
    type: "section.add",
    pageId: page.id,
    variant: definition.variant,
    index: selectedIndex === -1 ? undefined : selectedIndex + 1,
    sectionId,
  });
  if (ok) select({ kind: "section", id: sectionId }, { reveal: true });
  return ok;
}
