import { describe, expect, it } from "vitest";
import {
  formatLinkTarget,
  isPageRef,
  pageLinkResolver,
  pageRef,
  parseLinkTarget,
  resolveHref,
} from "./links";

const pages = [
  { id: "home", slug: "", sections: [{ id: "top" }] },
  { id: "about", slug: "about", sections: [{ id: "team" }] },
];

describe("link targets", () => {
  it("round-trips every kind", () => {
    for (const target of [
      { kind: "none" },
      { kind: "page", pageId: "about" },
      { kind: "page", pageId: "about", sectionId: "team" },
      { kind: "external", url: "https://example.com" },
      { kind: "email", address: "hi@example.com" },
      { kind: "phone", number: "+441234" },
    ] as const) {
      expect(parseLinkTarget(formatLinkTarget(target))).toEqual(target);
    }
  });

  it("only accepts well-formed page references", () => {
    expect(isPageRef(pageRef("about", "team"))).toBe(true);
    expect(isPageRef("page:")).toBe(false);
    expect(isPageRef("page:../x")).toBe(false);
  });

  it("resolves references to paths, same-page anchors or # for missing pages", () => {
    const fromHome = pageLinkResolver(pages, "home");
    expect(resolveHref("page:about", fromHome)).toBe("/about");
    expect(resolveHref("page:about#team", fromHome)).toBe("/about#team");
    expect(resolveHref("page:home#top", fromHome)).toBe("#top");
    expect(resolveHref("page:about#gone", fromHome)).toBe("/about");
    expect(resolveHref("page:deleted", fromHome)).toBe("#");
    expect(resolveHref("https://x.com", fromHome)).toBe("https://x.com");
    expect(resolveHref("page:about")).toBe("page:about");
  });
});
