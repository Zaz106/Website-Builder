# Roadmap

What's done, and what's deliberately left for later. Existing foundations support this direction;
new persisted capabilities may still require contract changes and versioned migrations.

Read [the September 2026 alignment review](PROJECT_REVIEW.md) for the source-based assessment
that led to the current work. Historical Done sections below describe their respective versions;
the schema v3 simplification supersedes v1 features it removed.

## Done (v0.2 rebuild)

- Framework-neutral `ProjectDocument` with Zod validation, versioned migrations and automatic
  conversion of the original builder's saved data.
- All edits as validated commands with patch-based undo/redo (coalesced typing, atomic batches).
- Self-describing blocks (`defineBlock` + typed fields) with a generated inspector; 2 reference
  blocks on the new token system and 37 legacy blocks migrated to the new contract.
- One renderer for canvas, preview and export; container-query responsiveness with real 390 / 768 /
  1440 px viewports and visual-only zoom.
- Editor shell: pages / layers / add-block panels, content and design inspector, canvas toolbar,
  project header, keyboard shortcuts, desktop-only gate.
- Multi-page sites with slugs and SEO fields; live preview at `/preview`.
- Export to Next.js (static, App Router) and React + Vite, both verified to install and build.
- AI content fill driven by block field definitions.
- Lint, typecheck, 120+ tests and CI.

## Done (v1 builder)

Schema v2 (migration `migrations.ts` → `migrateV1`). Details in `ARCHITECTURE.md` and `DESIGN.md`.

- **Design system v1.** Style-token registry (`core/theme/tokens.ts`), palettes and surfaces per
  mode, site → section → slot cascade with inherited/reset UI, sliders for continuous values.
- **Style kits** (`core/theme/kits.ts`) replace presets; `theme.applyKit` resets the site theme.
- **Slots, states, behaviours and runtime on `defineBlock()`.** Slot styles become scoped CSS
  (`slotStylesCss`); clicking inside a selected section selects a slot. Proven on `hero-media`
  and `features-cards` (slots) and `faq-b` / `faq-c` (states).
- **Section backgrounds** as a bounded layer stack (surface, image with focal point, overlay,
  blur, gradient, texture).
- **Structured links.** Internal links are stored as `page:<pageId>[#sectionId]` and resolved by
  the renderer and exporter; the v1 migration converts matching paths.
- **Shared components** (`project.shared`): nav and footer are shared by default; any section can
  be made shared; content edits on an instance edit the source.
- **Saved blocks** (`project.library`) and a Library tab for shared components, saved blocks and
  images (in use / unused, alt text, delete when unused).
- **Component states and Interact mode** on the canvas.
- **Viewports** mobile / tablet / laptop / desktop / wide / custom width, zoom presets.
- **IndexedDB persistence** with a one-time move from `localStorage`, live preview updates over
  `BroadcastChannel`, and a 25 MB image budget.
- **Site Flow view**: pages by clicks from home, links drawn between them, shared components
  once, broken links counted, block behaviours listed.
- **AI edits the site.** `/api/ai-edit` returns commands built from a small action vocabulary
  (`core/ai/edit.ts`); the editor re-validates and applies them as one undo step.
- Static blocks no longer ship `"use client"`; a registry test enforces the `runtime` flag.

## Done (v1 simplification, schema v3)

Owner feedback on v1: too much for users who've never used a design tool. Migration
`migrateV2` in `migrations.ts`. Details in `DESIGN.md` → "Current system".

- **Tokens and surfaces removed.** Styling is by element role (heading, subheading, body, pill,
  link, button, card, image): site settings style every element of a role, and a selected
  section styles each of its elements independently. Every block marks its elements with
  `data-slot` and declares their roles; content sits in `layout.inner` so width works.
- **Section background** is a custom colour or an image (focal point, overlay with colour,
  blur slider) plus an optional gradient. Texture and per-section colour mode are gone.
- **Site settings** trimmed: no Bold kit, no editing-palette toggle, no purple accent (migrated
  to the blue), no descriptions on kits.
- **No library.** Saved blocks and the Library tab are gone; unused images are pruned on load
  and uploading replaces an image. Shared components keep their icon; "Make shared" and
  "Detach" share one spot, the Add panel lists shared components, and an unused shared
  component is removed automatically.
- **Flow view** sits on the same pan/zoom camera as the page canvas.
- **Viewports** are mobile 390, tablet 768, laptop 1280 and desktop 1920.

## Done (focused editing and homepage proof, schema v4)

- Git baseline and GitHub remote established before the migration.
- Autosave writes are serialised, save status is revision-aware, project changes flush safely,
  and delayed/rejected writes have focused tests.
- Import-boundary tests now catch alias and relative-path violations across core, blocks, renderer,
  editor and export.
- Slots may bind to content fields and an optional visibility field. Bindings are validated against
  the block definition instead of inferred from rendered text or component-specific DOM.
- Repeater values receive stable `_key` identities through the v4 migration. A clicked repeated
  element targets one item's content while appearance remains shared by the declared slot.
- Element selection has a focused Content/Design inspector, parent breadcrumb, hover feedback,
  keyboard-safe section actions, and a restoration path for hidden optional elements.
- The supplied LMSC and Luxe implementations were evaluated, then removed after owner review found
  the ports were inferred rather than faithful. Legacy discovery and starter compositions are restored;
  future blocks will be selected or authored deliberately inside the builder.
- Unit, architecture, browser workflow, responsive-overflow and generated Next/Vite export-build
  checks cover the new contract and restored starter composition.

## Next: flat editor redesign

The next implementation is the editor-only visual and interaction redesign in
[FLAT_EDITOR_PLAN.md](FLAT_EDITOR_PLAN.md). It starts from the now-settled selection hierarchy and
does not change rendered websites, project data or block capabilities. Do not fold new features
into that pass.

Responsive sizing, link editing, image sizing and image overlays are tracked in
[OPEN_DESIGN_DECISIONS.md](OPEN_DESIGN_DECISIONS.md).

Interaction bindings, editable Flow wiring, more gradients and custom rich-text colours remain
parked until the flat redesign is complete and measured.

## After v1: publishing quality (parked, direction only)

Don't start these until v1 is done. The direction is recorded here so it isn't lost.

### Site identity and metadata live in the project

Metadata belongs in the document, not in the exporter. Export only _checks_ it. Today
`PageDocument.seo` has `title` and `description`. Extend it (schema bump plus migration):

| Site-level                      | Page-level                       |
| ------------------------------- | -------------------------------- |
| Site name                       | SEO title                        |
| Production URL                  | Meta description                 |
| Favicon (and generated icons)   | Slug                             |
| Default OG image                | Canonical override               |
| Social handles                  | OG title / description overrides |
| Default locale                  | OG image override                |
| Organisation / business details | Index / no-index                 |
| Title template (`%s · Site`)    |                                  |

A Site settings → Identity/SEO panel edits these at any time. Favicon and OG image go through
the existing asset pipeline.

### Phased export with preflight

Export becomes steps: identity (favicon, OG image, site URL), then a preflight review, then
download. Preflight separates:

- **Errors** (the export would really be broken): links to deleted pages, unresolved link
  targets, invalid assets.
- **Warnings** (the export works but SEO, accessibility or social previews suffer): missing
  favicon or OG image, missing or duplicate titles and descriptions, missing alt text, oversized
  images, broken heading structure (none or several `h1`, skipped levels), missing site URL
  (canonicals and sitemap need it).

Warnings never block export. The builder shouldn't nag.

### What the export generates

`sitemap.xml`, `robots.txt`, canonical tags, Open Graph and Twitter card tags, favicons/icons,
and JSON-LD where it fits (Organisation / LocalBusiness from site details, FAQPage from FAQ
blocks, BreadcrumbList for nested pages).

- **Next export:** use the framework's metadata API per route (check the docs in
  `node_modules/next/dist/docs/` first, as this Next version differs from older ones).
- **Vite export: every route must get its own crawlable HTML document** (prerendered at build),
  with its metadata in the static HTML. A client-rendered SPA that only sets metadata after
  JavaScript runs doesn't meet the bar. This is a requirement on the Vite exporter.

### SEO and AEO

There's no official "AEO approved" standard. Treat it as making pages easy for search engines and
answer engines to understand: semantic HTML, a clear heading hierarchy, descriptive titles and
headings, meaningful internal links (structured link targets help), structured data, useful alt
text, accessible markup and clean crawlable HTML. The block checklist in `BLOCKS.md` already
covers most of the markup side.

### Lighthouse

We can't honestly promise every exported site scores 100. Users can upload huge images, add
analytics or embeds, load many fonts or host badly, and scores vary between runs. The promise
is:

> Every built-in block and a representative untouched export pass strict Lighthouse,
> accessibility and performance budgets, and the builder tells users when their own changes
> reduce that.

To enforce it: add automated axe accessibility tests per block, visual regression tests and
Lighthouse CI against a sample export in CI. Static blocks ship no JavaScript (see
`ARCHITECTURE.md` → "Static vs interactive blocks"). Images are already re-encoded to WebP at
≤ 2000 px. Add responsive `srcset` sizes and lazy loading below the fold.

## Later

- **Angular export** — a new target in `src/export/templates.ts` plus Angular implementations of
  each block keyed by the same variant ids.
- **Editor light theme** — the editor's colours are already `--editor-*` tokens in
  `src/editor/editor.css`; add a `[data-editor-theme="light"]` set and a toggle.
- **Server persistence and accounts** — implement `ProjectRepository` against a database; the rest
  of the editor is unaffected.
- **Iframe canvas** — render the canvas inside an iframe for complete style isolation, if a block
  ever needs real viewport media queries or global CSS.
- **Shared rate limiting** for `/api/ai-content` and `/api/ai-edit` (currently in-memory per
  server instance, `src/app/api/_lib/gemini.ts`).
