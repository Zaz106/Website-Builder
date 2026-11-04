"use client";
import { useEffect, useState } from "react";
import { field } from "@/core/blocks";
import { createId } from "@/core/project";
import { FONTS, googleFontsHref } from "@/core/theme/fonts";
import type { SiteTheme } from "@/core/theme";
import { useProject, dispatch } from "../store/projectStore";
import { SiteSettings } from "../inspector/SiteSettings";
import { ImageControl } from "../inspector/ImageControl";
import { ColorInput } from "../ui/ColorInput";
import { Button, Field, TextInput } from "../ui/controls";
import { Select } from "../ui/Select";
import styles from "./shell.module.css";

export function BrandGuide({
  kind = "brand",
  schemeId,
}: {
  kind?: "brand" | "theme" | "scheme";
  schemeId?: string;
}) {
  const project = useProject();
  const { theme } = project;
  const brand = theme.brand ?? {
    logos: { light: { src: "", alt: "" }, dark: { src: "", alt: "" } },
    families: [...new Set(Object.values(theme.fonts))],
    schemes: [],
  };
  const [catalog, setCatalog] = useState(FONTS.map((f) => f.name));
  const [query, setQuery] = useState("");
  const [fullCatalog, setFullCatalog] = useState(false);
  const [browse, setBrowse] = useState(false);
  const [weights, setWeights] = useState<Record<string, number[]>>({});
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/fonts", { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        setCatalog(data.families);
        setFullCatalog(data.catalog);
        setWeights(data.weights ?? {});
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const update = (next: NonNullable<SiteTheme["brand"]>) =>
    dispatch({ type: "theme.brand", brand: next });
  const samples = catalog.filter((n) => n.toLowerCase().includes(query.toLowerCase())).slice(0, 12);
  const sampleHref = browse ? googleFontsHref(samples, weights) : null;
  return (
    <div className={styles.workspaceContent}>
      <div>
        {kind === "brand" && (
          <>
            <h2>Logos</h2>
            <div className={styles.brandGrid}>
              {(["light", "dark"] as const).map((mode) => (
                <ImageControl
                  key={mode}
                  field={field.image(`${mode === "light" ? "Light" : "Dark"} logo`, {
                    src: "",
                    alt: "",
                  })}
                  value={brand.logos[mode]}
                  onChange={(image, before = []) =>
                    dispatch([
                      ...before,
                      {
                        type: "theme.brand",
                        brand: { ...brand, logos: { ...brand.logos, [mode]: image } },
                      },
                    ])
                  }
                />
              ))}
            </div>
            <h2>Font families</h2>
            <p>
              Choose up to three families, then assign them to headings, body text in your themes.
            </p>
            {brand.families.map((name) => (
              <div key={name} className={styles.brandFontRow}>
                <span style={{ fontFamily: `"${name}"` }}>{name} — The quick brown fox</span>
                <Button
                  size="small"
                  disabled={brand.families.length <= 1 || Object.values(theme.fonts).includes(name)}
                  onClick={() =>
                    update({ ...brand, families: brand.families.filter((f) => f !== name) })
                  }
                >
                  Remove {name}
                </Button>
              </div>
            ))}
            <details onToggle={(e) => setBrowse(e.currentTarget.open)}>
              <summary>Browse font families</summary>
              {sampleHref && <link rel="stylesheet" href={sampleHref} />}
              <TextInput
                aria-label="Search fonts"
                placeholder="Search font families…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {!fullCatalog && (
                <p>
                  The included font catalog is available. The full catalog needs a configured Google
                  Fonts connection.
                </p>
              )}
              <div className={styles.brandGrid}>
                {samples.map((name) => (
                  <Button
                    key={name}
                    disabled={brand.families.includes(name) || brand.families.length >= 3}
                    style={{ fontFamily: `"${name}"` }}
                    onClick={() =>
                      update({
                        ...brand,
                        families: [...brand.families, name],
                        fontWeights: { ...brand.fontWeights, [name]: weights[name] ?? [400] },
                      })
                    }
                  >
                    {name}
                  </Button>
                ))}
              </div>
            </details>
          </>
        )}
        {kind === "scheme" && (
          <>
            <h2>Colour schemes</h2>
            <p>
              The base light/dark colours remain below. Add up to three named alternatives for
              sections.
            </p>
            {brand.schemes
              .filter((s) => !schemeId || s.id === schemeId)
              .map((scheme) => (
                <details key={scheme.id} open>
                  <summary>{scheme.name}</summary>
                  <Field label="Scheme name">
                    <TextInput
                      value={scheme.name}
                      onChange={(e) =>
                        update({
                          ...brand,
                          schemes: brand.schemes.map((s) =>
                            s.id === scheme.id ? { ...s, name: e.target.value } : s,
                          ),
                        })
                      }
                    />
                  </Field>
                  {(["light", "dark"] as const).map((mode) => (
                    <div key={mode}>
                      <h3>{mode}</h3>
                      {(
                        Object.keys(scheme.palettes[mode]) as (keyof typeof scheme.palettes.light)[]
                      ).map((key) => (
                        <Field key={key} label={key}>
                          <ColorInput
                            label={`${scheme.name} ${mode} ${key}`}
                            value={scheme.palettes[mode][key]}
                            onChange={(color) =>
                              update({
                                ...brand,
                                schemes: brand.schemes.map((s) =>
                                  s.id === scheme.id
                                    ? {
                                        ...s,
                                        palettes: {
                                          ...s.palettes,
                                          [mode]: { ...s.palettes[mode], [key]: color },
                                        },
                                      }
                                    : s,
                                ),
                              })
                            }
                          />
                        </Field>
                      ))}
                    </div>
                  ))}
                  <Button
                    variant="danger"
                    disabled={
                      project.pages.some((page) =>
                        page.sections.some((section) => section.overrides?.scheme === scheme.id),
                      ) ||
                      Object.values(project.shared).some(
                        (source) => source.overrides?.scheme === scheme.id,
                      )
                    }
                    title="Schemes used by sections must be unassigned before removal"
                    onClick={() =>
                      update({ ...brand, schemes: brand.schemes.filter((s) => s.id !== scheme.id) })
                    }
                  >
                    Remove scheme
                  </Button>
                </details>
              ))}
            <Button
              disabled={brand.schemes.length >= 3}
              onClick={() =>
                update({
                  ...brand,
                  schemes: [
                    ...brand.schemes,
                    {
                      id: createId("scheme"),
                      name: `Scheme ${brand.schemes.length + 1}`,
                      palettes: structuredClone(theme.palettes),
                    },
                  ],
                })
              }
            >
              Add colour scheme
            </Button>
          </>
        )}
        {kind === "theme" && <SiteSettings scope="brand" />}
        {kind === "theme" && (
          <Field label="Preview colour mode">
            <Select
              value={theme.mode}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
              onChange={(mode) =>
                dispatch({ type: "theme.setMode", mode: mode as "light" | "dark" })
              }
            />
          </Field>
        )}
      </div>
    </div>
  );
}
