"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Plus, Palette } from "lucide-react";
import { createId } from "@/core/project";
import type { PaletteColors, SiteTheme } from "@/core/theme";
import { dispatch, useProject } from "../store/projectStore";
import { Button, Field, TextInput } from "../ui/controls";
import { BrandGuide } from "./BrandGuide";
import styles from "./styleGuide.module.css";

type Guide = { kind: "brand" | "theme" | "scheme"; id?: string };
type Brand = NonNullable<SiteTheme["brand"]>;

export function StylePanel() {
  const { theme } = useProject();
  const brand: Brand = theme.brand ?? {
    logos: { light: { src: "", alt: "" }, dark: { src: "", alt: "" } },
    families: [...new Set(Object.values(theme.fonts))],
    schemes: [],
  };
  const concepts = brand.themes ?? [
    { id: "theme_default", name: "Theme 1", palettes: theme.palettes, fonts: theme.fonts },
  ];
  const [guide, setGuide] = useState<Guide | null>(null);
  const [schemesOpen, setSchemesOpen] = useState(true);
  const update = (next: Brand) => dispatch({ type: "theme.brand", brand: next });
  const addTheme = () => {
    const id = createId("theme");
    if (
      update({
        ...brand,
        themes: [
          ...concepts,
          {
            id,
            name: `Theme ${concepts.length + 1}`,
            palettes: structuredClone(theme.palettes),
            fonts: { ...theme.fonts },
          },
        ],
        activeThemeId: id,
      })
    )
      setGuide({ kind: "theme", id });
  };
  const addScheme = () => {
    const id = createId("scheme");
    if (
      update({
        ...brand,
        schemes: [
          ...brand.schemes,
          {
            id,
            name: `Scheme ${brand.schemes.length + 1}`,
            palettes: structuredClone(theme.palettes),
          },
        ],
      })
    )
      setGuide({ kind: "scheme", id });
  };
  return (
    <>
      <section className={styles.panelSection} aria-label="Themes">
        <h3>Themes</h3>
        <div className={styles.themeGrid}>
          {concepts.map((concept) => {
            const active = concept.id === (brand.activeThemeId ?? concepts[0].id);
            const palette = active ? theme.palettes[theme.mode] : concept.palettes[theme.mode];
            return (
              <button
                key={concept.id}
                className={styles.themeCard}
                style={{ background: palette.background, color: palette.primary }}
                data-active={active || undefined}
                aria-label={`Edit ${concept.name}`}
                onClick={() => setGuide({ kind: "theme", id: concept.id })}
              >
                <span className={styles.cardName}>{concept.name}</span>
                <span
                  className={styles.themeAa}
                  style={{ fontFamily: concept.fonts.heading, color: palette.primary }}
                >
                  Aa
                </span>
                <span className={styles.swatches}>
                  {[palette.background, palette.primary, palette.accent].map((color, i) => (
                    <i key={i} style={{ background: color }} />
                  ))}
                </span>
              </button>
            );
          })}
          <button
            className={styles.addCard}
            aria-label="Add theme"
            disabled={concepts.length >= 3}
            onClick={addTheme}
          >
            <Plus size={20} />
          </button>
        </div>
        <button className={styles.brandRow} onClick={() => setGuide({ kind: "brand" })}>
          <span className={styles.brandIcon}>
            Aa
            <span className={styles.swatches}>
              {[
                theme.palettes.light.background,
                theme.palettes.light.accent,
                theme.palettes.light.primary,
              ].map((color, i) => (
                <i key={i} style={{ background: color }} />
              ))}
            </span>
          </span>
          <span>
            <strong>Brand</strong>
            <small>Logos, colours and fonts</small>
          </span>
          <ChevronRight size={17} />
        </button>
      </section>
      <section className={styles.panelSection} aria-label="Colour schemes">
        <button
          className={styles.sectionToggle}
          aria-expanded={schemesOpen}
          onClick={() => setSchemesOpen(!schemesOpen)}
        >
          <Palette size={16} />
          <span>Colour schemes</span>
          <ChevronRight
            size={14}
            style={{ transform: schemesOpen ? "rotate(-90deg)" : "rotate(90deg)" }}
          />
        </button>
        {schemesOpen && (
          <div className={styles.schemeGrid}>
            {(["light", "dark"] as const).map((mode) => (
              <button
                className={styles.schemeCard}
                key={mode}
                aria-label={`Edit ${mode} base colours`}
                onClick={() => {
                  dispatch({ type: "theme.setMode", mode });
                  setGuide({ kind: "theme", id: brand.activeThemeId ?? concepts[0].id });
                }}
              >
                <PalettePreview palette={theme.palettes[mode]} />
                <span>{mode === "light" ? "Light" : "Dark"} base</span>
              </button>
            ))}
            {brand.schemes.map((scheme) => (
              <button
                className={styles.schemeCard}
                key={scheme.id}
                aria-label={`Edit ${scheme.name}`}
                onClick={() => setGuide({ kind: "scheme", id: scheme.id })}
              >
                <PalettePreview palette={scheme.palettes[theme.mode]} />
                <span>{scheme.name}</span>
              </button>
            ))}
            <button
              className={styles.addCard}
              aria-label="Add colour scheme"
              disabled={brand.schemes.length >= 3}
              onClick={addScheme}
            >
              <Plus size={20} />
            </button>
          </div>
        )}
      </section>
      {guide && <GuideDialog guide={guide} setGuide={setGuide} close={() => setGuide(null)} />}
    </>
  );
}

function PalettePreview({ palette }: { palette: PaletteColors }) {
  return (
    <span
      className={styles.palettePreview}
      style={{ background: palette.background, color: palette.primary }}
    >
      <span>
        Aa
        <i style={{ background: palette.accent }} />
      </span>
      <i className={styles.paletteTile} style={{ background: palette.secondary }} />
    </span>
  );
}

function GuideDialog({
  guide,
  setGuide,
  close,
}: {
  guide: Guide;
  setGuide: (g: Guide) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const finish = () => {
    ref.current?.close();
    close();
  };
  const { theme } = useProject();
  const brand = theme.brand!;
  const concept = brand.themes?.find((t) => t.id === guide.id);
  const active = concept?.id === brand.activeThemeId;
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const selectedScheme =
    guide.kind === "scheme" ? brand.schemes.find((s) => s.id === guide.id) : undefined;
  const palette =
    selectedScheme?.palettes[theme.mode] ??
    (concept && !active ? concept.palettes[theme.mode] : theme.palettes[theme.mode]);
  const fonts = concept && !active ? concept.fonts : theme.fonts;
  const title =
    guide.kind === "brand"
      ? "Brand"
      : guide.kind === "scheme"
        ? "Colour schemes"
        : (concept?.name ?? "Theme");
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label="Style guide"
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
      onClose={close}
    >
      <header className={styles.guideHeader}>
        <Button variant="ghost" onClick={finish}>
          <ArrowLeft size={17} /> Back to canvas
        </Button>
        <h1>Style guide</h1>
        <span>Changes save automatically</span>
        <Button variant="primary" onClick={finish}>
          Done
        </Button>
      </header>
      <div className={styles.guideBody}>
        <aside className={styles.guideControls} aria-label="Brand settings">
          <nav className={styles.guideTabs} aria-label="Style guide sections">
            {(["theme", "brand", "scheme"] as const).map((kind) => (
              <button
                key={kind}
                aria-pressed={guide.kind === kind}
                onClick={() =>
                  setGuide({ kind, id: kind === "theme" ? brand.activeThemeId : undefined })
                }
              >
                {kind === "theme" ? "Theme" : kind === "brand" ? "Brand" : "Colours"}
              </button>
            ))}
          </nav>
          <div className={styles.guideTitle}>
            <h2>{title}</h2>
            <p>
              {guide.kind === "brand"
                ? "Your shared logos and font library."
                : guide.kind === "scheme"
                  ? "Reusable palettes for individual sections."
                  : "Set the colours and typography for your site."}
            </p>
          </div>
          {guide.kind === "theme" && concept && (
            <div className={styles.themeActions}>
              <Field label="Theme name">
                <TextInput
                  aria-label="Theme name"
                  maxLength={40}
                  value={concept.name}
                  onChange={(e) => {
                    if (e.target.value.trim())
                      dispatch({
                        type: "theme.brand",
                        brand: {
                          ...brand,
                          themes: brand.themes!.map((t) =>
                            t.id === concept.id ? { ...t, name: e.target.value } : t,
                          ),
                        },
                      });
                  }}
                />
              </Field>
              {!active && (
                <Button
                  variant="primary"
                  onClick={() =>
                    dispatch({
                      type: "theme.brand",
                      brand: { ...brand, activeThemeId: concept.id },
                    })
                  }
                >
                  Apply theme
                </Button>
              )}
              {!active && (
                <Button
                  variant="danger"
                  onClick={() => {
                    if (
                      dispatch({
                        type: "theme.brand",
                        brand: {
                          ...brand,
                          themes: brand.themes!.filter((t) => t.id !== concept.id),
                        },
                      })
                    )
                      setGuide({ kind: "theme", id: brand.activeThemeId });
                  }}
                >
                  Remove theme
                </Button>
              )}
            </div>
          )}
          {guide.kind !== "theme" || active ? (
            <BrandGuide
              kind={guide.kind}
              schemeId={guide.kind === "scheme" ? guide.id : undefined}
            />
          ) : (
            <p className={styles.guideNote}>Apply this theme to edit its colours and typography.</p>
          )}
        </aside>
        <main
          className={styles.guidePreview}
          aria-label="Style preview"
          style={{ background: palette.background, color: palette.primary, fontFamily: fonts.body }}
        >
          <span className={styles.previewEyebrow}>YOUR STYLE GUIDE</span>
          <h2 style={{ fontFamily: fonts.heading }}>
            Make your brand
            <br />
            feel like you.
          </h2>
          <p style={{ color: palette.paragraph }}>
            A shared visual language for every page. Explore typography, colours and your brand
            assets together.
          </p>
          <div className={styles.previewButtons}>
            <span style={{ background: palette.accent, color: palette.background }}>
              Primary button
            </span>
            <span style={{ borderColor: palette.primary }}>Secondary button</span>
          </div>
          <div className={styles.previewPalette}>
            {Object.entries(palette).map(([key, color]) => (
              <div key={key}>
                <i style={{ background: color }} />
                <strong>{key}</strong>
                <small>{color}</small>
              </div>
            ))}
          </div>
          <section className={styles.typePreview}>
            <span>Typography</span>
            <h3 style={{ fontFamily: fonts.heading }}>Aa Bb Cc Dd Ee</h3>
            <p style={{ color: palette.paragraph }}>
              The quick brown fox jumps over the lazy dog.
              <br />
              0123456789 &amp; ! ?
            </p>
            <small>
              {fonts.heading} · {fonts.body}
            </small>
          </section>
        </main>
      </div>
    </dialog>
  );
}
