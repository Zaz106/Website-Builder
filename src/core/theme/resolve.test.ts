import { describe, expect, it } from "vitest";
import { findKit } from "./kits";
import { resolveSectionTheme, resolveSiteTheme, themeToCssVars } from "./resolve";
import type { SiteTheme } from "./types";

const theme: SiteTheme = {
  mode: "light",
  palettes: {
    light: { primary: "#1d1d1f", secondary: "#6e6e73", paragraph: "#515154", accent: "#0071e3", background: "#ffffff" },
    dark: { primary: "#f5f5f7", secondary: "#a1a1a6", paragraph: "#c7c7cc", accent: "#2997ff", background: "#0b0b0b" },
  },
  fonts: { heading: "Inter", body: "Inter" },
  showBadge: true,
  styles: {},
  layout: {},
};

describe("resolveSiteTheme", () => {
  it("uses the current mode's palette and background", () => {
    const resolved = resolveSiteTheme(theme);
    expect(resolved.colors).toEqual(theme.palettes.light);
    expect(resolved.background).toBe("#ffffff");
    expect(resolved.borderRadius).toBe("soft");
  });

  it("derives the coarse legacy shape from the button style", () => {
    expect(resolveSiteTheme({ ...theme, styles: { button: { radius: 0 } } }).borderRadius).toBe("sharp");
    expect(resolveSiteTheme({ ...theme, styles: { button: { radius: 30 } } }).borderRadius).toBe("rounded");
  });
});

describe("resolveSectionTheme", () => {
  it("matches the site theme without a background colour", () => {
    expect(resolveSectionTheme(theme, undefined)).toEqual(resolveSiteTheme(theme));
    expect(resolveSectionTheme(theme, {})).toEqual(resolveSiteTheme(theme));
    expect(resolveSectionTheme(theme, { background: { gradient: "glow" } })).toEqual(resolveSiteTheme(theme));
  });

  it("switches to the palette that reads on a custom background", () => {
    const dark = resolveSectionTheme(theme, { background: { color: "#101820" } });
    expect(dark.mode).toBe("dark");
    expect(dark.colors.primary).toBe(theme.palettes.dark.primary);
    expect(dark.background).toBe("#101820");
    const light = resolveSectionTheme({ ...theme, mode: "dark" }, { background: { color: "#f4f1ea" } });
    expect(light.mode).toBe("light");
    expect(light.colors.primary).toBe(theme.palettes.light.primary);
  });
});

describe("themeToCssVars", () => {
  it("exposes the variables blocks rely on", () => {
    const vars = themeToCssVars(resolveSiteTheme(theme));
    expect(vars["--color-accent"]).toBe("#0071e3");
    expect(vars["--section-bg"]).toBe("#ffffff");
    expect(vars["--button-bg"]).toBe("#0071e3");
    expect(vars["--radius-control"]).toBe("8px");
    expect(vars["--content-max"]).toBe("1200px");
    expect(vars["--font-heading"]).toContain('"Inter"');
  });

  it("follows site layout and a section's own width", () => {
    const withLayout = { ...theme, layout: { width: 960, spacing: 64 } };
    expect(themeToCssVars(resolveSiteTheme(withLayout))["--content-max"]).toBe("960px");
    expect(themeToCssVars(resolveSiteTheme(withLayout), 1400)["--content-max"]).toBe("1400px");
    expect(themeToCssVars(resolveSiteTheme(withLayout))["--section-space"]).toContain("64px");
  });

  it("uses a transparent button for the outlined variant", () => {
    const outlined = resolveSiteTheme({ ...theme, styles: { button: { variant: "outlined" } } });
    expect(themeToCssVars(outlined)["--button-bg"]).toBe("transparent");
  });

  it("every kit resolves", () => {
    const kit = findKit("Studio")!;
    const vars = themeToCssVars(
      resolveSiteTheme({ ...theme, palettes: kit.palettes, styles: kit.styles, layout: kit.layout }),
    );
    expect(vars["--color-accent"]).toBe(kit.palettes.light.accent);
    expect(vars["--radius-control"]).toBe("40px");
  });
});
