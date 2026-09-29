import { describe, expect, it } from "vitest";
import { sectionSpacingCss } from "./layout";
import {
  elementStylesCss,
  fluidSize,
  roleControls,
  sanitizeSlotStyles,
  siteStyleFor,
  slotControls,
  type SlotDef,
} from "./slots";

const slots: Record<string, SlotDef> = {
  heading: { label: "Heading", role: "heading" },
  cta: { label: "Button", role: "button", variant: "ghost" },
  logo: {
    label: "Logo",
    role: "heading",
    controls: ["color", "size"],
    siteProps: ["color"],
  },
  card: { label: "Card", role: "card", repeats: true },
};

describe("element styles", () => {
  it("keeps declared slots, allowed props and in-range values only", () => {
    const clean = sanitizeSlotStyles(
      {
        heading: { color: "accent", radius: 8, size: "not-a-size" },
        cta: { variant: "outlined", color: "url(javascript:x)" },
        logo: { size: 30, weight: 700 },
        unknown: { color: "accent" },
      },
      slots,
    );
    expect(clean.heading).toEqual({ color: "accent" });
    expect(clean.cta).toEqual({ variant: "outlined" });
    expect(clean.logo).toEqual({ size: 30 });
    expect(clean).not.toHaveProperty("unknown");
  });

  it("offers each role its own controls, narrowed by the slot", () => {
    expect(slotControls(slots.logo).map((c) => c.key)).toEqual(["color", "size"]);
    expect(roleControls("card").map((c) => c.key)).not.toContain("size");
    expect(roleControls("heading").find((c) => c.key === "size")?.control).toMatchObject({ min: 20, max: 120 });
  });

  it("lets a slot opt out of site-wide props", () => {
    expect(siteStyleFor(slots.logo, { heading: { color: "accent", size: 80 } })).toEqual({ color: "accent" });
    expect(siteStyleFor(slots.heading, { heading: { color: "accent", size: 80 } })).toEqual({
      color: "accent",
      size: 80,
    });
  });

  it("layers the site style for a role under the section's own style", () => {
    const css = elementStylesCss(
      "sec_1",
      slots,
      { heading: { color: "accent", size: 64 }, button: { padding: 32 } },
      { heading: { color: "#ff0000" } },
    );
    expect(css).toContain('[data-section-id="sec_1"] [data-slot="heading"]{');
    expect(css).toContain("color:#ff0000 !important");
    expect(css).toContain(`font-size:${fluidSize(64)} !important`);
    expect(css).toContain("padding-inline:32px !important");
    expect(css).not.toContain('[data-slot="card"]');
  });

  it("recolours a button while keeping its declared look", () => {
    const css = elementStylesCss("s", slots, undefined, { cta: { color: "primary" } });
    expect(css).toContain("background:transparent !important");
    expect(css).toContain("color:var(--color-primary) !important");
  });

  it("never emits unvalidated input or escapes its scope", () => {
    const css = elementStylesCss("sec_1", slots, undefined, {
      heading: { color: "accent" },
      cta: { color: "red;} body{display:none" },
    } as never);
    expect(css).toContain("var(--color-accent)");
    expect(css).not.toContain("display:none");
    expect(elementStylesCss('x"]{}', slots, undefined, { heading: { color: "accent" } })).toBe("");
  });

  it("scales type with the page, never below legible", () => {
    expect(fluidSize(16)).toBe("16px");
    expect(fluidSize(64)).toMatch(/^clamp\(38px, .+cqi, 64px\)$/);
  });
});

describe("section spacing", () => {
  it("pads the block root from site spacing, overridden per section", () => {
    expect(sectionSpacingCss("s", {}, undefined)).toBe("");
    const css = sectionSpacingCss("s", { spacing: 96 }, { spaceTop: 0 });
    expect(css).toContain('[data-section-id="s"] > :last-child{');
    expect(css).toContain("padding-top:0px !important");
    expect(css).toContain("padding-bottom:clamp(48px");
  });
});
