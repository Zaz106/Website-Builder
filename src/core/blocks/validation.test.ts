import { describe, expect, it } from "vitest";
import { field } from "./fields";
import { resolveContent, sanitizeProps } from "./define";
import type { AnyBlockDefinition } from "./types";

const definition: AnyBlockDefinition = {
  type: "fixture",
  variant: "fixture",
  version: 1,
  label: "Fixture",
  category: "test",
  status: "stable",
  component: () => null,
  fields: {
    title: field.text("Title", "Default", { maxLength: 4 }),
    count: field.number("Count", 2, { min: 1, max: 3 }),
    choice: field.select("Choice", "a", [{ value: "a", label: "A" }]),
    items: field.list("Items", ["one"], { min: 1, max: 2 }),
    image: field.image("Image", { src: "asset:default", alt: "Default" }),
    link: field.link("Link", { label: "Default", href: "page:about" }),
    rows: {
      kind: "repeater",
      label: "Rows",
      min: 1,
      max: 2,
      default: [{ link: { label: "Row", href: "page:about" } }],
      fields: { link: field.link("Link", { label: "Row", href: "page:about" }) },
    },
  },
};

describe("declared content validation", () => {
  it("enforces bounds and membership without retaining unknown fields", () => {
    expect(
      sanitizeProps(definition, {
        title: "Too long",
        count: 100,
        choice: "invalid",
        items: [],
        extra: "discard",
      }),
    ).toEqual({ title: "Too ", count: 3, choice: "a", items: ["one"] });
  });
  it("resolves absent and malformed defaults, including repeater children", () => {
    const content = resolveContent(
      definition,
      { image: [], link: 7, rows: [{ link: null }] },
      {
        asset: (id) => (id === "default" ? "/default.png" : undefined),
        link: (pageId) => (pageId === "about" ? "/about" : undefined),
      },
    );
    expect(content.image).toEqual({ src: "/default.png", alt: "Default" });
    expect(content.link).toEqual({ label: "Default", href: "/about" });
    expect(content.rows).toEqual([
      expect.objectContaining({ link: { label: "Row", href: "/about" } }),
    ]);
  });
  it("keeps safe partial URL typing and removes nested undeclared fields", () => {
    expect(
      sanitizeProps(definition, { link: { href: "https:", label: 5, newTab: "yes", code: "x" } })
        .link,
    ).toEqual({ href: "https:", label: "Default" });
    expect(sanitizeProps(definition, { link: { href: "javascript:alert(1)" } })).toEqual({});
    const content = resolveContent(definition, {
      rows: [{ _key: "same", link: {} }, { _key: "same", link: {} }, { link: {} }],
    });
    const rows = content.rows as { _key: string }[];
    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((row) => row._key)).size).toBe(2);
  });
});
