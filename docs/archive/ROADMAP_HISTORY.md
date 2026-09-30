# Historical delivery record

Reference only; use ../ROADMAP.md for current priorities.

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
