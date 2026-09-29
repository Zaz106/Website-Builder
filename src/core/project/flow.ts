import type { BlockBehaviour, BlockRegistry } from "../blocks";
import { parseLinkTarget } from "../blocks/links";
import type { PageDocument, ProjectDocument } from "./types";

/**
 * What the site does, derived from the document on every call: pages are nodes, links are edges,
 * block behaviours are listed per section. Nothing here is stored, so the Flow view can never
 * disagree with the site. Shared components appear once, not on every page that uses them.
 */

export type FlowLink = {
  /** Where in the section's content the link lives, e.g. "cta" or "links[2]" */
  field: string;
  /** The link's visible text, when it has one */
  label: string;
} & (
  | { kind: "page"; pageId: string; targetSectionId?: string; broken: boolean }
  | { kind: "external"; href: string }
);

export type FlowSection = {
  id: string;
  label: string;
  /** Instances of a shared component; its links and behaviours are on the shared node */
  sharedId?: string;
  hidden: boolean;
  links: FlowLink[];
  behaviours: readonly BlockBehaviour[];
};

export type FlowPage = { page: PageDocument; sections: FlowSection[] };

export type FlowShared = {
  id: string;
  name: string;
  links: FlowLink[];
  behaviours: readonly BlockBehaviour[];
  /** Pages with an instance, in page order */
  usedOn: string[];
};

/** `from` is a page id or a shared component id; `to` is always a page id. */
export type FlowEdge = { from: string; to: string };

export type SiteFlow = {
  pages: FlowPage[];
  shared: FlowShared[];
  edges: FlowEdge[];
  brokenLinks: number;
};

type Found = { field: string; label: string; href: string };

/** Every href in a section's content: link objects (`{ label, href }`) and bare page refs. */
function findLinks(value: unknown, path: string, out: Found[]) {
  if (typeof value === "string") {
    if (value.startsWith("page:")) out.push({ field: path, label: "", href: value });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, i) => findLinks(item, `${path}[${i}]`, out));
    return;
  }
  if (!value || typeof value !== "object") return;
  const record = value as Record<string, unknown>;
  if (typeof record.href === "string") {
    out.push({
      field: path,
      label: typeof record.label === "string" ? record.label : "",
      href: record.href,
    });
    return;
  }
  for (const [key, child] of Object.entries(record)) {
    findLinks(child, path ? `${path}.${key}` : key, out);
  }
}

/** The page and external links in a section's content. Mail, phone and "#" links are skipped. */
export function sectionLinks(
  props: Record<string, unknown>,
  pages: readonly PageDocument[],
): FlowLink[] {
  const found: Found[] = [];
  findLinks(props, "", found);
  const links: FlowLink[] = [];
  for (const { field, label, href } of found) {
    const target = parseLinkTarget(href);
    if (target.kind === "page") {
      const page = pages.find((p) => p.id === target.pageId);
      const broken =
        !page || (!!target.sectionId && !page.sections.some((s) => s.id === target.sectionId));
      links.push({
        field,
        label,
        kind: "page",
        pageId: target.pageId,
        targetSectionId: target.sectionId,
        broken,
      });
    } else if (target.kind === "external" && /^https?:\/\//i.test(target.url)) {
      links.push({ field, label, kind: "external", href: target.url });
    }
  }
  return links;
}

export function siteFlow(project: ProjectDocument, registry: BlockRegistry): SiteFlow {
  const edges = new Map<string, FlowEdge>();
  let brokenLinks = 0;
  const addEdges = (from: string, links: FlowLink[], selfPage?: string) => {
    for (const link of links) {
      if (link.kind !== "page") continue;
      if (link.broken) brokenLinks++;
      else if (link.pageId !== selfPage) {
        edges.set(`${from}>${link.pageId}`, { from, to: link.pageId });
      }
    }
  };

  const shared: FlowShared[] = Object.values(project.shared).map((source) => {
    const links = sectionLinks(source.props, project.pages);
    addEdges(source.id, links);
    return {
      id: source.id,
      name: source.name,
      links,
      behaviours: registry.get(source.variant)?.behaviours ?? [],
      usedOn: project.pages
        .filter((p) => p.sections.some((s) => s.sharedId === source.id))
        .map((p) => p.id),
    };
  });

  const pages: FlowPage[] = project.pages.map((page) => ({
    page,
    sections: page.sections.map((section) => {
      const source = section.sharedId ? project.shared[section.sharedId] : undefined;
      const def = registry.get(source?.variant ?? section.variant);
      const label = section.name ?? source?.name ?? def?.label ?? section.variant;
      if (source) {
        return { id: section.id, label, sharedId: source.id, hidden: !!section.hidden, links: [], behaviours: [] };
      }
      const links = sectionLinks(section.props, project.pages);
      addEdges(page.id, links, page.id);
      return {
        id: section.id,
        label,
        hidden: !!section.hidden,
        links,
        behaviours: def?.behaviours ?? [],
      };
    }),
  }));

  return { pages, shared, edges: [...edges.values()], brokenLinks };
}

/**
 * Pages grouped by how many clicks they are from the home page (shared components count as part
 * of every page they're on). Pages nothing links to come last, as `orphans`.
 */
export function flowDepths(flow: SiteFlow): { levels: string[][]; orphans: string[] } {
  const out = new Map<string, Set<string>>();
  const link = (from: string, to: string) => {
    if (!out.has(from)) out.set(from, new Set());
    out.get(from)!.add(to);
  };
  for (const edge of flow.edges) {
    const source = flow.shared.find((s) => s.id === edge.from);
    if (source) for (const pageId of source.usedOn) link(pageId, edge.to);
    else link(edge.from, edge.to);
  }

  const home = flow.pages.find((p) => p.page.slug === "")?.page.id ?? flow.pages[0]?.page.id;
  const depth = new Map<string, number>();
  const levels: string[][] = [];
  if (home) {
    depth.set(home, 0);
    let frontier = [home];
    while (frontier.length) {
      levels.push(frontier);
      const next: string[] = [];
      for (const id of frontier) {
        for (const to of out.get(id) ?? []) {
          if (depth.has(to)) continue;
          depth.set(to, levels.length);
          next.push(to);
        }
      }
      frontier = flow.pages.map((p) => p.page.id).filter((id) => next.includes(id));
    }
  }
  const orphans = flow.pages.map((p) => p.page.id).filter((id) => !depth.has(id));
  return { levels, orphans };
}
