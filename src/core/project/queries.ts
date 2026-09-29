import type { PageDocument, ProjectDocument, SectionInstance } from "./types";

export function findPage(project: ProjectDocument, pageId: string): PageDocument | undefined {
  return project.pages.find((p) => p.id === pageId);
}

export function findSection(
  project: ProjectDocument,
  sectionId: string,
): { page: PageDocument; section: SectionInstance; index: number } | undefined {
  for (const page of project.pages) {
    const index = page.sections.findIndex((s) => s.id === sectionId);
    if (index !== -1) return { page, section: page.sections[index], index };
  }
  return undefined;
}

export function pagePath(page: Pick<PageDocument, "slug">): string {
  return page.slug ? `/${page.slug}` : "/";
}

/** Every font family used by the project (theme + nothing else yet). */
export function usedFonts(project: ProjectDocument): string[] {
  return [...new Set([project.theme.fonts.heading, project.theme.fonts.body])];
}
