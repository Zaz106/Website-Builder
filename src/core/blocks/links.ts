/**
 * Where a link goes. Internal destinations are stored as references to a page (and optionally a
 * section on it), never as URL strings, so renaming a page can't break a link, the Flow view knows
 * what connects to what, and AI can say "go to Contact" without inventing URLs. The renderer turns
 * a reference into a path, just as it turns `asset:<id>` into an image URL.
 * Copied verbatim into exports; keep it dependency-free.
 */

export const PAGE_REF_PREFIX = "page:";

const ID = "[A-Za-z0-9_-]{1,64}";
const PAGE_REF = new RegExp(`^${PAGE_REF_PREFIX}(${ID})(?:#(${ID}))?$`);

export type LinkTarget =
  | { kind: "none" }
  | { kind: "page"; pageId: string; sectionId?: string }
  | { kind: "external"; url: string }
  | { kind: "email"; address: string }
  | { kind: "phone"; number: string };

export type LinkKind = LinkTarget["kind"];

/** Turns a page id (and section id) into the path to link to, or undefined if the page is gone. */
export type LinkResolver = (pageId: string, sectionId?: string) => string | undefined;

export const pageRef = (pageId: string, sectionId?: string) =>
  `${PAGE_REF_PREFIX}${pageId}${sectionId ? `#${sectionId}` : ""}`;

export function isPageRef(href: string): boolean {
  return PAGE_REF.test(href);
}

export function parseLinkTarget(href: string): LinkTarget {
  const value = href.trim();
  if (!value || value === "#") return { kind: "none" };
  const page = PAGE_REF.exec(value);
  if (page)
    return page[2]
      ? { kind: "page", pageId: page[1], sectionId: page[2] }
      : { kind: "page", pageId: page[1] };
  if (/^mailto:/i.test(value)) return { kind: "email", address: value.slice(7) };
  if (/^tel:/i.test(value)) return { kind: "phone", number: value.slice(4) };
  return { kind: "external", url: value };
}

export function formatLinkTarget(target: LinkTarget): string {
  switch (target.kind) {
    case "none":
      return "#";
    case "page":
      return pageRef(target.pageId, target.sectionId);
    case "email":
      return `mailto:${target.address.trim()}`;
    case "phone":
      return `tel:${target.number.replace(/[^\d+]/g, "")}`;
    case "external":
      return target.url.trim();
  }
}

/** A page reference as a path; other hrefs unchanged. Without a resolver references are kept. */
export function resolveHref(href: string, resolve?: LinkResolver): string {
  const page = PAGE_REF.exec(href);
  if (!page || !resolve) return href;
  return resolve(page[1], page[2]) ?? "#";
}

/** Builds a resolver from a site's pages: "/about", "/about#sec_1" or "#sec_1" on the same page. */
export function pageLinkResolver(
  pages: readonly {
    id: string;
    slug: string;
    sections?: readonly { id: string; hidden?: boolean }[];
  }[],
  currentPageId?: string,
): LinkResolver {
  return (pageId, sectionId) => {
    const page = pages.find((p) => p.id === pageId);
    if (!page) return undefined;
    const path = page.slug ? `/${page.slug}` : "/";
    if (!sectionId) return path;
    if (page.sections && !page.sections.some((s) => s.id === sectionId && !s.hidden)) return path;
    return page.id === currentPageId ? `#${sectionId}` : `${path}#${sectionId}`;
  };
}
