# Luxe Web Builder — Project Summary (for revamp planning)

Snapshot date: 28 Sep 2026. This document describes the project exactly as it exists in code today, so it can be handed to an external AI/architect to plan a revamp of architecture, design and scalability.

---

## 1. What the product is

A visual, **section-based website builder** that runs as a Next.js web app.

- The user builds a marketing/landing site by stacking **pre-built sections** (nav, hero, features, testimonials, pricing, FAQ, CTA, gallery, stats, logo banner, footer).
- Each section type has several **design variants** (37 in total). The user picks a variant, edits its text, and applies **global styles** (colours, fonts, border radius, button style, light/dark theme).
- A zoomable, pannable **canvas** shows a live render of the page. A "Dev" mode shows desktop/tablet/mobile widths side by side.
- The user can open a full-screen **Preview** (device frames, zoom, orientation), **Export** a standalone Next.js project as a ZIP, and use **AI Content Fill** (Google Gemini) to write copy for every visible section from a business description.
- It is **not** a free-form drag-and-drop pixel editor. Layout freedom is limited to choosing, ordering, showing/hiding and duplicating sections.
- Up to **5 pages** per project. There is no backend persistence, no user accounts, and no multi-project support.

---

## 2. Tech stack

| Area           | Choice                                                                                                            |
| -------------- | ----------------------------------------------------------------------------------------------------------------- |
| Framework      | Next.js 16.3.6 (App Router, Turbopack)                                                                            |
| UI             | React 19.2.8, TypeScript 5 (strict)                                                                               |
| Styling        | Plain global CSS files per layout component, CSS Modules per section, heavy inline `style={{}}` objects           |
| Icons          | `lucide-react`                                                                                                    |
| ZIP generation | `jszip` (server side)                                                                                             |
| AI             | Google Gemini `gemini-2.5-flash` via REST `fetch` (no SDK)                                                        |
| State          | A single React Context (`BuilderContext`)                                                                         |
| Persistence    | Browser `localStorage` (builder state), `sessionStorage` (preview hand-off)                                       |
| Fonts          | 11 Google Fonts loaded via one `<link>`; Satoshi (Fontshare, self-hosted `.otf` in `public/fonts`) is the default |
| Tooling        | No ESLint config, no Prettier, no tests, no CI, no Storybook                                                      |

Environment variable: `GEMINI_API_KEY` in `.env.local` (AI fill returns HTTP 503 with a clear message if it is missing).

---

## 3. Routes

| Route                  | File                              | Purpose                                                     |
| ---------------------- | --------------------------------- | ----------------------------------------------------------- |
| `/`                    | `src/app/page.tsx`                | The builder (`<BuilderLayout />`)                           |
| `/preview`             | `src/app/preview/page.tsx`        | Full-screen preview, reads a snapshot from `sessionStorage` |
| `POST /api/export`     | `src/app/api/export/route.ts`     | Builds and streams `website.zip`                            |
| `POST /api/ai-content` | `src/app/api/ai-content/route.ts` | Generates section copy with Gemini                          |

`src/app/layout.tsx` is a minimal root layout. `src/app/globals.css` defines the dark builder theme, CSS variables (`--background`, `--foreground`, `--border`, `--font-heading`, `--font-body`) and the Satoshi `@font-face` rules.

---

## 4. Folder structure

```
my-app/
  public/fonts/                     Satoshi-{Light,Regular,Medium,Bold,Black}.otf (+ licence)
  src/app/
    layout.tsx, page.tsx, globals.css
    preview/page.tsx
    api/export/route.ts             ~590 lines
    api/ai-content/route.ts         ~310 lines
  src/components/builder/
    BUILDER_CONTEXT_OVERVIEW.txt    Older design doc (partly out of date, see §12)
    context/BuilderContext.tsx      All global state, undo/redo, persistence
    export/exportProject.ts         Client helper: POST /api/export → download
    layout/                         App shell (each .tsx has a sibling .css)
      BuilderLayout.tsx             Provider + shell, keyboard shortcuts
      BuilderHeader.tsx             Return, undo/redo, Dev, Export, Preview
      BuilderSidebar.tsx            ~810 lines: page switcher, 4 accordions, AI modal
      BuilderSecondarySidebar.tsx   Design picker / content editor / font picker
      BuilderCanvas.tsx             ~550 lines: pan/zoom/pinch canvas + dev mode
      BuilderBottomBar.tsx          Mobile/tablet toolbar
    sidebar/
      types.ts                      SectionItem, ToolSection
      panels/                       StartSection, SectionsSection, GlobalStylesSection, ContentSection
      widgets/ColorPickerPopup.tsx  Custom HSV colour picker
      widgets/colorUtils.ts         hex↔HSV, luminance, contrastText, invertForTheme
    preview/PreviewPage.tsx         Preview UI ("floating island" toolbar)
    sections/
      COMPONENT_GUIDE.md            How to author a section variant
      _shared/index.ts              Variant registry (type → variants → component)
      _shared/contentSchemas.ts     ~410 lines: editable fields + defaults per variant, font list
      _shared/presets.ts            6 style presets (light + dark palettes)
      _shared/styles.ts             RADIUS maps, theme colour helpers, button style helpers
      _shared/layout.module.css     .inner / .footerInner width wrappers (container queries)
      nav/ hero/ features/ testimonials/ gallery/ pricing/ faq/ cta/ footer/ stats/ logobanner/
                                    One .tsx + one .module.css per variant
```

Approximate size: sections ~6,600 lines (79 files), layout ~3,000, sidebar ~1,300, preview ~500, context ~290, API routes ~900.

---

## 5. Data model (all in `BuilderContext.tsx`)

```ts
type GlobalStyles = {
  colors: { primary; secondary; paragraph; accent }; // hex strings
  borderRadius: "sharp" | "soft" | "rounded";
  buttonStyle: "filled" | "outlined";
  theme: "light" | "dark";
  fonts: { heading: string; body: string }; // font family names
  showBadge: boolean; // small eyebrow "badge" labels in some sections
  activePresetName?: string; // last preset applied
};

type SectionItem = {
  id: string; // "hero", "features", or "features-1727…" for added/duplicated sections
  title: string; // display name
  isVisible: boolean; // hidden sections stay in the list (and act as the "add section" menu)
  isLocked?: boolean; // nav, hero, footer: cannot be moved/hidden/duplicated
  designVariant?: string; // e.g. "hero-b", "cta-immersive"
};

type PageSections = Record<number, SectionItem[]>; // pages 1..5
type SectionContent = Record<sectionId, Record<fieldKey, string>>; // user-edited text
```

Transient UI state in the same context: `activePage`, `activeConfigId` (which panel is open in the secondary sidebar — a plain section id, `"content:<id>"`, or `"font-pairing"`), `scrollToSectionId`, `isAiGenerating`, plus undo/redo (`undo`, `redo`, `canUndo`, `canRedo`, `pushHistory`).

**Important modelling quirks**

- The section **type is inferred from the id prefix** (`"testimonials-123"` → `testimonials`). There is no explicit `type` field.
- `sectionContent` is keyed by **section id only, not by page**. New pages reuse ids like `nav`, `hero`, `cta`, so **editing the hero on page 2 also changes the hero on page 1**.
- All content values are **strings**. Lists are comma-separated strings (`"Home, About, Contact"`), split at render time.
- Content keys are **per variant**; switching variants keeps old keys in state but the new variant may not read them.

Default state: page 1 seeded with 11 section slots (8 visible), Satoshi fonts, rounded/outlined, light theme, purple accent `#6c5ce7`.

---

## 6. How the builder works (UI and data flow)

**Shell (`BuilderLayout`)** wraps everything in `<BuilderProvider>` and owns `sidebarOpen`, `activeToolSection`, `canvasScale`, `devMode`. It registers keyboard shortcuts: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y (undo/redo), Ctrl+P (preview), Ctrl+E (export), Esc (close panel). Preview/export shortcuts work by `document.getElementById(...).click()` on header buttons.

**Header**: "Return" (`router.back()` — left over from the original host app), undo/redo, Dev toggle, Export, Preview.

**Left sidebar (300px)**

- Editable project title (local state only; not persisted or exported).
- Page switcher: add (max 5), duplicate, delete pages.
- Search box (filters the Sections list).
- Accordion **1. Start**: 6 style presets (Minimal, Apple, Elegant, Bold, Clean, Tech), "Randomize Layout" (random variant per section), "Random Style" (random preset), and a sun/moon **theme toggle** that inverts colour lightness via HSV.
- Accordion **2. Sections**: ordered list with HTML5 drag-and-drop reordering (locked sections block drop positions), duplicate, hide ("trash" actually hides). "+" menu re-shows hidden sections or adds Feature Sections (max 3).
- Accordion **3. Global Style**: 4 colour swatches with a custom HSV picker, font pairing (opens secondary sidebar), border radius, button style, badge show/hide, and a second Light/Dark theme control that re-applies the active preset's palette.
- Accordion **4. Content**: list of visible sections → opens the content editor. The sparkles icon opens the **AI Content Fill** modal.

**Secondary sidebar (280px, slides out)** has three modes based on `activeConfigId`:

1. **Design picker**: every variant of the section type rendered live at 960px and scaled down into a 140px card.
2. **Content editor**: form generated from `variantContentSchemas[variant]`; field types are `text`, `textarea`, `list`.
3. **Font pairing**: 11 Google Fonts for heading and body.

**Canvas**: custom transform-based pan/zoom (wheel, Ctrl+wheel zoom 0.25×–3×, drag, pinch, touch). Page width = `window.screen.width`. Sections are wrapped in `container-type: inline-size` so section CSS uses `@container` queries and `cqi` units. Click (<5px movement) selects a section; hover shows an overlay label. Dev mode renders 1920 / 768 / 375 px pages side by side (the same React tree rendered three times).

**Mobile/tablet (≤1024px)**: sidebar becomes a drawer, and a floating bottom bar toggles the accordions and zoom.

**Persistence**: whole state (`globalStyles`, `pageSections`, `sectionContent`, `activePage`) is saved to `localStorage["luxe-builder-state"]` with an 800ms debounce, and loaded after mount to avoid hydration mismatches. No schema versioning or migration.

**Undo/redo**: in-memory snapshot stack (max 50). Snapshots are pushed automatically when `globalStyles` or `pageSections` change. Text edits are not individually tracked. `pushHistory` is exposed but unused.

**Preview**: the header writes `{ globalStyles, sections (active page only), sectionContent }` to `sessionStorage["luxe-preview"]` and opens `/preview` in a new tab. The preview re-renders sections inside a second `BuilderProvider` seeded with that snapshot (no iframe). It offers desktop/tablet/mobile widths, landscape toggle, zoom steps 50–150%, refresh and fullscreen.

---

## 7. Section component system

Every variant is a client component with one prop, `sectionId`. It calls `useBuilder()` to read `globalStyles` and `sectionContent[sectionId]`, falls back to hard-coded defaults, and styles itself with:

- a CSS Module for layout/responsive rules (`@container` at 1024px / 640px / 430px),
- `layout.inner` / `layout.footerInner` from `_shared/layout.module.css` for content width,
- inline styles for everything theme-driven (colours, fonts, radius, button style), using helpers in `_shared/styles.ts` (`RADIUS`, `RADIUS_CARD`, `themeBg`, `themeCardBg`, `themeBorder`, `buttonStyles`, `ghostButtonStyles`, `contrastText`).

Variant inventory (37):

| Type         | Variants                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------ |
| nav          | nav-a (Horizontal Bar), nav-b (Centered Stack)                                             |
| hero         | hero-a (Centered), hero-b (Split), hero-c (Statement)                                      |
| features     | features-a … features-e (Card Grid, Numbered List, Values Grid, Service List, Split Image) |
| testimonials | testimonials-a/b/c (Three Column, Single Column, Carousel)                                 |
| gallery      | gallery-a/b (Grid, Masonry)                                                                |
| pricing      | pricing-a/b/c                                                                              |
| faq          | faq-a/b/c (Stacked, Accordion, Centered Accordion)                                         |
| cta          | cta-bold, -centered, -flat, -split, -split-flipped, -gradient, -dark-banner, -immersive    |
| footer       | footer-classic, -spinny, -bigname, -immersive, -minimal, -corporate                        |
| stats        | stats-a                                                                                    |
| logobanner   | logobanner-a                                                                               |

**Adding a variant requires editing three separate registries by hand** (all currently in sync, 37 entries each):

1. `sections/_shared/index.ts` — component registry.
2. `sections/_shared/contentSchemas.ts` — editable fields and defaults.
3. `app/api/export/route.ts` — `VARIANT_FILES` source path map (plus a duplicated `DEFAULT_VARIANTS` and `GOOGLE_FONTS` list).

Default copy is also duplicated: once in `contentSchemas.ts` and again as `??` fallbacks inside each component.

Images: there are none. All image areas are CSS placeholders.

---

## 8. Export system (`/api/export`)

1. Client posts `{ globalStyles, pageSections (all pages), sectionContent }`.
2. Server collects visible sections across all pages and the set of variants in use.
3. For each variant, it **reads the section `.tsx` source file from disk** (`process.cwd()/src/components/builder/sections/...`) and rewrites it with **regular expressions**: `BuilderContext` import → `@/config/siteConfig`, `useBuilder()` → `useSite()`, `colorUtils` / `_shared/styles` imports → `@/utils/*`, `var(--preview-vh, 100vh)` → `100vh`. Copies the CSS Module alongside.
4. Generates `siteConfig.ts` (static `globalStyles` + filtered `sectionContent`, with `useSite()` returning them), `globals.css`, `layout.tsx` (Google Font `<link>` only for used fonts), and one `page.tsx` per builder page (page 1 → `/`, page N → `/page-N`).
5. Copies `colorUtils.ts`, `_shared/styles.ts`, `layout.module.css`, Satoshi `.otf` files if used, and boilerplate (`package.json` pinned to Next 16.1.6 / React 19.2.3, `tsconfig.json`, `next.config.ts`, `README.md`).
6. Returns the ZIP.

The exported site is fully static: every component is still a `"use client"` component reading from a hard-coded config, forms submit nowhere, nav links don't link between exported pages, and there are no images or SEO settings per page.

---

## 9. AI Content Fill (`/api/ai-content`)

- Client sends `{ prompt, sections: [{ id, title, variantId }], hp }` (`hp` is a honeypot field).
- Server checks: same-origin via `Origin` header substring match, API key present, **in-memory per-IP rate limit** (10 requests / 10 min), 16KB body cap, prompt sanitised to printable ASCII and 600 chars.
- Field lists are resolved **server-side** from `variantContentSchemas` (the client can't inject fields).
- Builds one prompt, calls Gemini REST, extracts JSON (handles code fences), keeps only known fields, strips HTML, normalises list fields, and returns `{ content }`, which is merged into `sectionContent`.
- The canvas shows a shimmer and an "AI is writing your content" banner while it runs.

---

## 10. Styling and design system (builder UI)

- Dark UI: `#161616` panels, `#1f1f1f` canvas with an infinite grid, `#0a0a0a` page background, purple accent `#987ed2` for active states.
- Styling is spread across ~12 plain global `.css` files (class names like `.section-item`, `.accordion-header` are global and could collide), CSS Modules for sections, and many inline style objects, including hover effects done by mutating `e.currentTarget.style` in `onMouseEnter`/`onMouseLeave`.
- No design tokens for the builder chrome beyond a few CSS variables; colours, spacing and radii are hard-coded throughout.
- Font picker offers 11 Google Fonts. Satoshi (the default) is not in the picker, so once changed it can only come back via localStorage reset.

---

## 11. Known issues, tech debt and scalability risks

**Architecture / state**

1. One monolithic context: any change (including typing one character) re-renders every consumer, including every section on the canvas (three times in Dev mode) and every live preview card in the design picker.
2. Section type is encoded in the id string; the export route and the registry each have their own prefix-parsing logic.
3. `sectionContent` is not page-scoped, so pages share content for sections with the same id.
4. Content is untyped strings; lists are comma-joined strings (commas inside items break them).
5. Undo/redo uses snapshot copies of the whole state and misses text edits; `pushHistory` uses nested `setState` calls to read state.
6. Two different theme toggles with different behaviour (HSV invert vs re-apply preset palette).
7. `localStorage` persistence has no versioning; a schema change will load stale/invalid shapes.
8. Large components mix concerns (`BuilderSidebar.tsx` ~810 lines holds page management, AI modal, add-section logic, theme toggle).

**Section system** 9. Three hand-maintained registries per variant plus duplicated defaults, which is error-prone as the library grows. 10. Every variant is bundled and imported eagerly (no code splitting). 11. No image, link/URL, toggle, number, rich-text or repeatable-item field types. Card counts are fixed by schema (`card1Title`, `card2Title`, …). 12. Some section CSS still references variables from the original host app (`--color-primary`, `--color-secondary`, `--color-text-main` in `BoldCTA.module.css` and `MinimalFooter.module.css`); they're overridden inline, so they're harmless but dead.

**Export** 13. Reads source files from disk at request time. This breaks on serverless hosts (for example Vercel) unless the files are explicitly traced/bundled. 14. Regex-based source rewriting is fragile; any new import pattern in a section breaks the exported project. 15. Exported `package.json` pins older Next/React versions than the app uses. 16. Exported sites have no inter-page navigation, SEO/meta per page, images, forms or analytics.

**AI** 17. In-memory rate limiting doesn't survive restarts or scale across instances; origin check is substring-based. 18. Prompt sanitiser strips all non-ASCII (accents, emoji, non-Latin languages).

**Product / infra** 19. No backend, database, auth, multi-project support, sharing, publishing/hosting, or collaboration. 20. No tests, linting, type-safe schema validation (e.g. Zod), error boundaries or telemetry. 21. Accessibility: many clickable `div`s without roles/keyboard support in the sidebar; canvas interactions are mouse/touch only. 22. "Return" header button calls `router.back()`, which no longer makes sense now that the builder is the homepage.

---

## 12. Accuracy notes on the older docs

`src/components/builder/BUILDER_CONTEXT_OVERVIEW.txt` (Mar 2026) is partly out of date. The code now **has** localStorage persistence, undo/redo, multi-page export, a connected AI fill, stats/logo banner sections, section duplication and page duplication. Section components use CSS Modules **and** inline styles, not inline-only. Its route paths (`/web-builder`, `/web-builder/preview`) are now `/` and `/preview`.

---

## 13. Changes made while integrating into this project

- Installed missing dependencies: `lucide-react`, `jszip`.
- Made the builder the homepage (`/`) and moved preview to `/preview`; removed the old `/web-builder` routes, which imported a stylesheet from the original project that didn't exist here (`@/components/ui/temp.css`).
- Replaced the create-next-app starter page, starter CSS and Geist fonts with a builder global stylesheet that defines the CSS variables the builder expects, a dark base theme, and Satoshi `@font-face` rules.
- Added the Satoshi font files (from Fontshare, free licence included) to `public/fonts`; they're the default builder font and the export route bundles them.
- Updated the Preview button and "Back to Editor" links to the new routes.
- Fixed duplicated sections (other than Features/Stats/Logo Banner) not rendering on the canvas: the registry now resolves any `type-suffix` id.
- Verified: `tsc` clean, `next build` clean, no runtime or hydration errors on `/` or `/preview`, export returns a valid ZIP, AI endpoint returns the expected "key not configured" response.

---

## 14. Suggested questions for the revamp

- Should projects live in a database with auth, multiple projects and version history, instead of `localStorage`?
- Should the page model become a proper document tree (`pages[] → sections[] → typed props`) with page-scoped content and explicit `type` fields, validated by a schema library?
- Can each section variant be a single self-describing module (component + schema + defaults + thumbnail + export metadata), auto-registered so one file adds a variant?
- Should state move to a store with selectors (for example Zustand, or Redux with Immer) and command-based undo/redo (or patches) so edits don't re-render the whole canvas?
- Should export stop rewriting source with regex, for example by sharing a runtime section package between the builder and exported sites, or rendering to static HTML/CSS?
- Should the canvas render inside an iframe so page CSS is isolated from builder CSS and responsive widths are real viewports?
- What's the design-token strategy (builder chrome and generated sites), and should styling standardise on one approach (CSS Modules + CSS variables, or Tailwind)?
- Hosting/publishing: one-click deploy of exported sites, custom domains, forms and CMS back ends?
