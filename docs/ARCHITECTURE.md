# Architecture

Website Builder is a desktop-only visual website builder. Users compose pages from pre-built **blocks**, edit
their content and design through a generated inspector, preview the result, and export a real
Next.js or React + Vite project.

Start with [HANDOVER.md](HANDOVER.md) for status and priorities. Current styling is schema v4's element-role system, documented in [DESIGN.md](DESIGN.md).

The core rule: **the project document is the product.** The editor, preview, AI and exporter all
read and write one framework-neutral JSON document through a small set of validated commands.

```
                ┌──────────────────────────── src/core (pure TS, no React/Next) ───────────────┐
                │ project/   ProjectDocument types, Zod schema, migrations, shared, flow       │
                │ commands/  Command union + applyCommand() + Zod command schema               │
                │ blocks/    defineBlock(), field helpers, registry, links, rich text          │
                │ theme/     kits, element roles/slots, backgrounds, colour, themeToCssVars()  │
                │ ai/        AI edit: page context, prompt, reply → commands                   │
                └──────────────────────────────────────────────────────────────────────────────┘
                         ▲                     ▲                        ▲
 src/blocks  ────────────┘   src/renderer ─────┘      src/export ───────┘
 (pure React components     (SiteRoot, PageRenderer,   (buildExport: copies core/theme,
  + definitions)             SectionRenderer)           core/blocks, renderer and used blocks
                                   ▲                    verbatim, generates project.json + app)
                 ┌─────────────────┼──────────────────┐
           src/editor         src/editor/preview   exported sites
     (canvas, panels,         (/preview route)     (Next.js / Vite)
      inspector, stores)
```

## Directory map

| Path              | Responsibility                                                                      |
| ----------------- | ----------------------------------------------------------------------------------- |
| `src/core`        | Framework-free domain logic. Unit tested. Parts are copied into exports.            |
| `src/blocks`      | One folder per block variant: `index.ts` (definition) + component + CSS.            |
| `src/renderer`    | The only way a document becomes HTML. Shared by canvas, preview and export.         |
| `src/editor`      | The editor app: stores, persistence, shell, canvas, panels, inspector, AI.          |
| `src/export`      | Builds export file trees and project templates.                                     |
| `src/app`         | Routes: `/` (editor), `/preview`, `/api/export`, `/api/ai-content`, `/api/ai-edit`. |
| `docs/legacy`     | The original builder's docs and a zip of its source, for reference only.            |
| `docs/DESIGN.md`  | The design system: element roles, the style cascade, backgrounds, layout.           |
| `docs/ROADMAP.md` | Order of work, including post-v1 export preflight, SEO and Lighthouse.              |

## The project document

Defined in `src/core/project/types.ts`, validated by `schema.ts`:

- `ProjectDocument` — `schemaVersion` (4), `id`, `name`, timestamps, `theme`, `pages[]`,
  `assets` and `shared` (shared components).
- `PageDocument` — `id`, `name`, `slug` (`""` is the home page), `seo`, `sections[]`.
- `SectionInstance` — `id`, `type`, `variant`, `version`, `props`, optional `overrides`, `hidden`,
  `name`, `sharedId`, and `interactions` (reserved for interaction bindings; nothing reads it yet).

### Shared components

A section with `sharedId` is an instance of `project.shared[sharedId]`: the source holds the
type, variant, version, props and overrides, and the instance only keeps its id, `hidden` and
`name`. `resolveShared(section, shared)` (`src/core/project/shared.ts`) gives the section as it
renders; the renderer, inspector, Flow view and exporter all go through it. Content commands
(`section.updateProps`, `setVariant`, `setOverrides`) on an instance edit the source, so every
page changes. New projects share the nav and footer; new pages reuse them. `shared.detach` turns
an instance back into an independent copy. Every command ends with `pruneShared`, so a shared
component nothing uses any more is removed: making a section shared and detaching it again,
however often, never leaves components behind.

In the editor, "Make shared" and "Detach" sit in the same place in the section inspector, and
the Add panel lists shared components so one can be placed on another page. There is no saved
block library.

**Loading always goes through `migrateProject(raw, registry)`**: it converts the original builder's
localStorage format, runs schema migrations, validates with Zod, and runs per-block `migrate`
functions. It returns warnings (e.g. unknown blocks) rather than throwing where it can.

To change the document shape: bump `CURRENT_SCHEMA_VERSION`, add a function to `MIGRATIONS` in
`migrate.ts`, update the schema, and add a test in `migrate.test.ts`.

## Commands and history

Every change to a project is a `Command` (`src/core/commands/types.ts`), applied by the pure
`applyCommand(draft, command, { registry })`. Commands enforce invariants (unique slugs, the home
page can't be deleted, pinned nav/footer placement, `maxPerPage`, valid colours, props sanitised
against block fields) and throw `CommandError` otherwise.

`src/editor/store/projectStore.ts` (Zustand + Immer patches) wraps this:

- `dispatch(command | command[], { coalesceKey })` — an array is one atomic undo step; a
  `coalesceKey` merges rapid edits (typing) into one step.
- `undo()` / `redo()` apply inverse patches. History is capped at 200 steps.

`commandSchema` (`src/core/commands/schema.ts`) validates commands from untrusted sources. This is
the interface for AI: **the AI emits commands, never code.**

- `/api/ai-content` returns field content that the dialog applies with `section.updateProps`.
- `/api/ai-edit` edits the page and site. The editor sends a compact page description
  (`buildEditContext`). The model answers with actions from a small vocabulary (`setContent`,
  `setLayout`, `addSection`, `styleSection`, `applyKit`, `setStyles`, `setSiteLayout`,
  `setSeo`…), and `parseEditResponse` (`src/core/ai/edit.ts`) turns only allowed actions into
  commands: fields a block doesn't have, unknown sections, unsafe links and out-of-range styles are
  dropped, and the result must pass `commandSchema`. The editor re-validates, tries each command
  on a scratch copy (`src/editor/ai/applicable.ts`) and dispatches the survivors as one undo
  step.

Both routes share the origin check, rate limiter and Gemini call in `src/app/api/_lib/gemini.ts`.

UI-only state (active page, section/slot/item selection, viewport, zoom, Canvas/Flow view,
Interact mode, previewed block states, open panels) lives separately in `editorStore.ts` and is
never saved as part of the project.

### Editor appearance preference

The editor has a separate `system | light | dark` preference under `builder:editor-theme` in localStorage. A head script resolves it before paint; `src/editor/theme/useEditorTheme.ts` subscribes to system and cross-tab changes. CSS tokens on the document root reach shell and portalled controls. This preference never enters project commands, history, IndexedDB documents or export payloads. See [EDITOR_DESIGN.md](EDITOR_DESIGN.md).

## Assets

Uploaded images live in `project.assets` (`id`, `name`, `type`, `src` as a data URL, `width`,
`height`). Fields reference them as `asset:<id>`. Every layer re-checks uploads, because saved
projects and AI/imported commands are untrusted:

1. **Upload** (`src/editor/assets/importImage.ts`): the pipeline runs these checks in order.
   - Type allowlist (PNG, JPEG, WebP, GIF, SVG), a 10 MB limit, and magic bytes that must match the
     declared type.
   - Header dimensions within limits.
   - The browser decodes the image and redraws it on a canvas, then re-encodes it as WebP
     (JPEG fallback) at ≤ 2000 px. Only re-encoded raster pixels are kept; metadata and appended payloads are dropped.
   - SVG follows a separate sanitisation path: reject executable/embedded content, strip event/style
     attributes and external references, check dimensions, and validate the stored payload.
   - A total storage budget (25 MB, kept in line with the `/api/export` body limit).
2. **Commands**: `asset.add` validates with `isValidAsset` (`src/core/project/assets.ts`), which
   checks the data URL format, the magic bytes, the size and the dimensions. `asset.remove` is
   refused while anything (pages, shared components) still uses the image.
3. **Load**: `migrateProject` drops invalid assets and images nothing uses. There is no image
   library: uploading into an image control replaces the image.
4. **Render**: `resolveContent` resolves asset refs and sanitises every image `src` and link
   `href` (see `BLOCKS.md` → Images and links).
5. **Export**: the editor sends only the assets the site uses; `buildExport` writes only
   referenced assets to `public/assets/`, re-sniffing the bytes before writing.

## Persistence

`src/editor/persistence/repository.ts` defines an async `ProjectRepository` interface. The default
implementation is `IndexedDbRepository` (database `luxe-builder`, stores `projects` and `meta`),
which moves projects saved by the older `LocalStorageRepository` over on first open.
`LocalStorageRepository` remains as the fallback when IndexedDB is unavailable. Saves are
announced on a `BroadcastChannel` (`repository.subscribe`) so an open preview tab reloads.

Swapping in a server/database backend means implementing that interface; nothing else changes.
Unreadable data, and a project's pre-migration copy, are backed up under `luxe:backup:*` in
localStorage when there's room. `useAutosave` debounces saves (400 ms) and submits them to a
serial latest-value queue. Save state is tied to the submitted revision, so an older write cannot
mark newer edits saved. The queue flushes safely when the tab is hidden, unloads or changes project.

## Rendering

- `SiteRoot` sets the site CSS variables (`themeToCssVars`) and layout tokens, and is a CSS
  container (`container: site / inline-size`).
- `SectionRenderer` resolves shared components, the block definition and content (asset refs
  and `page:` links resolved), applies section overrides to the theme as CSS variables, paints
  the background layers, emits the scoped slot CSS, and renders the pure block component. The
  wrapper carries `id` and `data-section-id`, so `page:x#section` links scroll to it.
- `PageRenderer` renders a page's visible sections and builds the link resolver for that page.

**Responsive rules use container queries, not media queries**, so the editor canvas can render a
true 390 / 768 / 1280 / 1920 px frame (mobile, tablet, laptop, desktop) at any zoom. Zoom is a
visual `transform` only.

The **Flow view** (`src/editor/flow`) is derived on every render by `siteFlow()`
(`src/core/project/flow.ts`): pages grouped by clicks from home, page links as edges, shared
components listed once with the pages they're on, broken links counted, and each block's
declared `behaviours` shown read-only. It stores nothing.

### Canvas camera

Both views sit on the same pan/zoom architecture. `createCamera()` (`src/editor/canvas/camera.ts`)
makes a camera that reads and writes its pan and zoom in `editorStore`; `camera` drives the page
canvas and `flowCamera` the Flow view. `activeCamera()` returns the one for the current view, so
the bottom toolbar's zoom controls and the keyboard shortcuts work in both. `World` renders the
transformed layer for either camera, and content inside it is laid out in unscaled pixels.

Responsive shell widths belong to `--editor-*` CSS tokens. `shell/layout.ts` measures actual inspector occlusion; both cameras and selection overlays use this geometry rather than duplicating width constants. Resize observers preserve zoom and the centred world point across layout changes. Editor thumbnails measure available width without changing the block render viewport. The shell contract and viewport/DPI validation matrix are in `EDITOR_DESIGN.md`.

## Export

`buildExport(project, target)` produces a file map that `/api/export` zips:

- Copied verbatim: `src/core/theme`, `src/core/blocks`, `src/renderer`, `src/blocks/_shared`,
  `src/core/project/types.ts`, `src/core/project/shared.ts`, and only the block folders the
  project uses.
- Generated: `src/project.json` (hidden sections removed, shared components inlined into each
  page, defaults resolved, `page:` links turned into paths, `shared` emptied), a
  registry of the used blocks, fonts, and the framework shell from `templates.ts`.
- Only blocks with `runtime: "interactive"` carry `"use client"`; the rest render as static
  HTML in the Next export. `registry.test.ts` fails if a block uses hooks or event handlers
  without declaring it, or declares it without needing it.
- Dependency versions live in `src/export/versions.ts` and are tested against `package.json`.

Because blocks and the renderer are copied as-is, **they must not import from the editor, Next.js,
Zod, Zustand or Immer.** `buildExport.test.ts` enforces this.

To add a target (e.g. Angular), add a template function next to `nextFiles`/`viteFiles`. Angular
can't reuse the React components, so it will need its own block implementations keyed by the same
variant ids; the document format doesn't change.

## Links, interactions and states

> **Status:** structured links, the Flow view, block states, Interact mode, behaviours and the
> runtime flag are implemented as described below, with two differences from the original plan:
> link targets are stored as strings (`page:<pageId>[#sectionId]`, parsed by
> `src/core/blocks/links.ts`) rather than objects, so existing `{ label, href }` link fields
> didn't change shape; and states are declared with labelled options
> (`states: { open: { label, options } }`). Interaction ports and bindings (overlays, modals) are
> still planned.

### Two views of one document

- **Canvas:** what the site looks like.
- **Flow:** what the site does. Pages are nodes, and interactive slots (buttons, nav items,
  menu toggles, form submits) are ports. The wiring shows where every button goes and what
  every hidden or moving part (burger menu, accordion, tabs, modal) does.

The Flow view is **derived** from the document (link targets and interaction bindings). It never
stores its own graph, otherwise the site and the wiring would eventually disagree. External
services (for example a contact form that sends an email) can plug in later as extra actions.
They're an extension, not the point of the feature.

### Structured link targets

Internal destinations should stop being URL strings. A link field stores a target:

```ts
type LinkTarget =
  | { kind: "page"; pageId: string; sectionId?: string }
  | { kind: "external"; url: string }
  | { kind: "email"; address: string }
  | { kind: "phone"; number: string };
```

The renderer and exporter turn `pageId` into `/pricing` (plus `#section` when present). The
benefits: changing a slug can't break links, the Flow view knows what connects to what, AI can
say "make this button go to Contact" without inventing URLs, and export preflight can detect
links to deleted pages. It needs a migration that converts existing `href` strings to targets
(a matching slug becomes `page`, anything else becomes `external`/`email`/`phone`), and the
existing href sanitising still applies to `external`.

### Interaction ports and bindings

Blocks declare named ports, meaning which of their slots can trigger which actions:

```ts
interactions: {
  primaryAction:   ["navigate", "scroll", "openOverlay"],
  secondaryAction: ["navigate", "scroll"],
  menuToggle:      ["toggle"],
}
```

`SectionInstance.interactions` (`InteractionBinding` in `src/core/project/types.ts`) already
reserves storage for bindings. Its `navigate` action should use `LinkTarget` when this lands.
Commands validate a binding against the block's declared ports.

There are two kinds of interaction:

- **User-configurable:** button → page / section / overlay. Set in the inspector and shown in
  Flow.
- **Intrinsic behaviour:** accordion row opens, burger toggles the menu, carousel arrows
  change slide, tabs switch. The block author defines these, and users never wire them by hand.
  Flow still shows them (read-only) so the site's behaviour is visible.

### Component states and Interact mode

Hidden states (open FAQ answer, open mobile menu, active tab, gradients that only appear on
hover) can't be designed if they can't be seen. Blocks declare their states:

```ts
states: { accordion: ["closed", "open"], menu: ["closed", "open"] }
```

- The inspector offers **Preview state** (Default / Open…). That is editor state in
  `editorStore`, never saved, unless the user deliberately sets a default such as "first
  question open", which is then a normal prop.
- A canvas toggle **Select ↔ Interact**: Select edits as today. Interact lets you click the FAQ,
  open the menu and use tabs or carousels on the canvas without opening the preview.

### Static vs interactive blocks

For export performance, blocks declare `runtime: "static" | "interactive"`. A testimonial
section ships no JavaScript. An accordion, mobile menu or carousel does. Exporters keep static
blocks as server/static HTML, and only interactive ones become client components. Decide this
before every block quietly becomes stateful.

## Quality gates

- `npm run check` — ESLint, `tsc --noEmit`, Vitest.
- `npm run build` — production build.
- CI (`.github/workflows/ci.yml`) runs both.
- `src/blocks/registry.test.ts` renders every block with defaults, with empty props and on a dark
  background, checks definitions are consistent, that every `data-slot` it renders is declared
  with a role, and that `runtime` matches the code — a broken new block fails the tests.
