import { describe, expect, it } from "vitest";
import { dropIndex } from "./useSectionDrag";

describe("dropIndex", () => {
  // nav, a, b, c, footer — only a, b, c can move
  const ids = ["nav", "a", "b", "c", "footer"];

  it("maps a slot among movable sections to a section.move index", () => {
    expect(dropIndex(ids, "a", ["b", "c"], 0)).toBe(1);
    expect(dropIndex(ids, "a", ["b", "c"], 1)).toBe(2);
    expect(dropIndex(ids, "a", ["b", "c"], 2)).toBe(3);
    expect(dropIndex(ids, "c", ["a", "b"], 0)).toBe(1);
  });

  it("keeps hidden sections in place relative to their neighbours", () => {
    const withHidden = ["nav", "a", "hidden", "b", "footer"];
    expect(dropIndex(withHidden, "a", ["b"], 1)).toBe(3);
  });
});
