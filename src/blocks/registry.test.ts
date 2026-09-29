import { getDefaultContent, resolveContent, sanitizeProps, type FieldMap } from "@/core/blocks";
import { createProject, type SectionInstance } from "@/core/project";
import { isElementRole, resolveSectionTheme } from "@/core/theme";
import { SectionRenderer } from "@/renderer";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { registry } from "./registry";

const theme = createProject(registry).theme;
const blocksDir = path.join(process.cwd(), "src/blocks");

describe("block registry", () => {
  it("has blocks", () => {
    expect(registry.all.length).toBeGreaterThan(30);
  });

  it.each(registry.all.map((d) => [d.variant, d] as const))("%s is well-formed", (variant, def) => {
    expect(fs.existsSync(path.join(blocksDir, def.type, variant, "index.ts"))).toBe(true);
    expect(variant.startsWith(`${def.type}-`)).toBe(true);
    expect(def.version).toBeGreaterThanOrEqual(1);
    expect(Object.keys(def.fields).length).toBeGreaterThan(0);

    const defaults = getDefaultContent(def);
    expect(sanitizeProps(def, defaults)).toEqual(defaults);
    expect(resolveContent(def, {})).toEqual(defaults);
    for (const [key, field] of Object.entries(def.fields as FieldMap)) {
      if (field.kind === "select") {
        expect(
          field.options.map((o) => o.value),
          key,
        ).toContain(field.default);
      }
    }
  });

  it.each(registry.all.map((d) => [d.variant, d] as const))(
    "%s renders with defaults, empty props and a dark background",
    (_, def) => {
      const section: SectionInstance = {
        id: "s1",
        type: def.type,
        variant: def.variant,
        version: def.version,
        props: getDefaultContent(def),
      };
      const render = (s: SectionInstance) =>
        renderToStaticMarkup(createElement(SectionRenderer, { section: s, theme, registry }));
      const dark = { background: { color: "#111111" } };

      expect(render(section)).toContain('data-section-id="s1"');
      expect(() => render({ ...section, props: {} })).not.toThrow();
      expect(() => render({ ...section, overrides: dark })).not.toThrow();
      expect(resolveSectionTheme(theme, dark).mode).toBe("dark");
    },
  );

  it.each(registry.all.map((d) => [d.variant, d] as const))(
    "%s declares every element it marks, with a role",
    (_, def) => {
      const html = renderToStaticMarkup(
        createElement(SectionRenderer, {
          section: { id: "s1", type: def.type, variant: def.variant, version: def.version, props: {} },
          theme: { ...theme, showBadge: true },
          registry,
        }),
      );
      const marked = new Set([...html.matchAll(/data-slot="([^"]+)"/g)].map((m) => m[1]));
      const declared = def.design?.slots ?? {};
      for (const slot of marked) {
        expect(declared[slot], `${slot} is rendered but not declared`).toBeDefined();
        expect(isElementRole(declared[slot].role), `${slot} role`).toBe(true);
      }
    },
  );

  it.each(registry.all.map((d) => [d.variant, d] as const))(
    "%s declares its runtime truthfully",
    (variant, def) => {
      const dir = path.join(blocksDir, def.type, variant);
      const sources = fs
        .readdirSync(dir)
        .filter((f) => /\.(tsx?|jsx?)$/.test(f) && !f.includes(".test."))
        .map((f) => fs.readFileSync(path.join(dir, f), "utf8"));
      const usesClient = sources.some((s) => /^\uFEFF?["']use client["']/.test(s));
      const interactive = sources.some((s) => /\buse[A-Z]\w*\s*[<(]|\bon[A-Z]\w+=\{/.test(s));
      // Static blocks export as server-rendered HTML; anything with state or handlers must say so.
      expect(interactive, "uses hooks or event handlers").toBe(def.runtime === "interactive");
      expect(usesClient, '"use client" directive').toBe(def.runtime === "interactive");
    },
  );

  it.each(
    registry.all.filter((d) => d.design?.slots).map((d) => [d.variant, d] as const),
  )("%s renders every declared slot", (_, def) => {
    const html = renderToStaticMarkup(
      createElement(SectionRenderer, {
        section: { id: "s1", type: def.type, variant: def.variant, version: def.version, props: {} },
        theme: { ...theme, showBadge: true },
        registry,
      }),
    );
    for (const slot of Object.keys(def.design!.slots!)) {
      expect(html, slot).toContain(`data-slot="${slot}"`);
    }
  });

  it("states and behaviours reference declared names", () => {
    for (const def of registry.all) {
      for (const b of def.behaviours ?? []) {
        if (b.state) expect(def.states?.[b.state], `${def.variant}: ${b.state}`).toBeDefined();
      }
      if (def.states) expect(def.runtime, def.variant).toBe("interactive");
    }
  });

  it("renders a placeholder for missing blocks", () => {
    const html = renderToStaticMarkup(
      createElement(SectionRenderer, {
        section: { id: "x", type: "hero", variant: "hero-zzz", version: 1, props: {} },
        theme,
        registry,
      }),
    );
    expect(html).toContain("Missing block");
  });
});
