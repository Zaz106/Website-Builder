import type { ProjectDocument, SectionInstance, SharedSection } from "./types";

/**
 * Shared components: a page section with `sharedId` renders the shared source's variant, content
 * and overrides. Copied verbatim into exports (the renderer uses it); keep it dependency-free.
 */
export function resolveShared(
  section: SectionInstance,
  shared: Record<string, SharedSection> | undefined,
): SectionInstance {
  const source = section.sharedId ? shared?.[section.sharedId] : undefined;
  if (!source) return section;
  return {
    ...section,
    type: source.type,
    variant: source.variant,
    version: source.version,
    props: source.props,
    overrides: source.overrides,
  };
}

/** Pages and sections that use a shared component. */
export function sharedUsage(project: Pick<ProjectDocument, "pages">, sharedId: string) {
  return project.pages.flatMap((page) =>
    page.sections.filter((s) => s.sharedId === sharedId).map((section) => ({ page, section })),
  );
}

/**
 * Removes shared sources no page uses any more, so detaching and re-sharing never piles up
 * forgotten components. Returns how many were removed.
 */
export function pruneShared(project: Pick<ProjectDocument, "pages" | "shared">): number {
  const used = new Set(project.pages.flatMap((p) => p.sections.map((s) => s.sharedId)));
  let removed = 0;
  for (const id of Object.keys(project.shared)) {
    if (used.has(id)) continue;
    delete project.shared[id];
    removed++;
  }
  return removed;
}
