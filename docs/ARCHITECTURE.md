# Architecture

**IMPLEMENTED**, unless a limitation is explicitly identified below. Verified at the
[current checkpoint](CHECKPOINT.md). Future work belongs in [ROADMAP.md](ROADMAP.md).

Website Builder is a desktop-first editor for constrained, reusable website blocks. Preserve
the current UI described in [EDITOR_DESIGN.md](EDITOR_DESIGN.md). Improve component quality
without replacing the document, command or rendering architecture.

## System boundaries

- `src/core/project`: serialisable document, schema, migrations, factories, assets, shared
  sections and derived Flow data.
- `src/core/commands`: command types, external-input schema and domain reducer.
- `src/core/blocks`: definitions, fields, content resolution, typed links and registry.
- `src/core/theme`: bounded style registries, inheritance and CSS generation.
- `src/core/ai`: context and constrained AI actions translated into commands.
- `src/blocks`: portable React components, definitions and CSS Modules.
- `src/renderer`: SiteRoot, PageRenderer, SectionRenderer; the common rendering path.
- `src/editor`: UI, transient state, command dispatch/history and local persistence.
- `src/export`: copies portable source and generates target-specific applications.
- `src/app`: Next routes for editor, preview and export/AI APIs.

Core has no editor, renderer or application dependency. React types are allowed in the block
contract; core has no React runtime dependency. Portable blocks/render/theme code cannot import
Next, editor/export internals, Zod, Zustand or Immer. Architecture tests check alias and relative
import boundaries. See [BLOCKS.md](BLOCKS.md) for authoring rules.

## The document is the website

`core/project/types.ts` defines schema **v5**:

- ProjectDocument: identity/timestamps, theme, pages, assets and shared sources.
- PageDocument: identity, name, unique slug (`""` is home), title/description SEO and sections.
- SectionInstance: identity, block type/variant/version, props, optional overrides, hidden flag,
  saved layer name, shared reference and reserved interaction bindings.
- SharedSection: identity/name, block type/variant/version, content and design overrides.
- Asset: a discriminated image, bounded download file or named YouTube reference. Images retain
  dimensions/alt/focal point; files store base64 bytes and safe filenames; videos store a provider
  ID and canonical URL. Content references uploads with `asset:<id>`.
- Theme brand: shared light/dark logos, up to three selected families and three named light/dark
  schemes. Optional font-weight metadata supports catalog fonts in exports.

This is framework-neutral JSON. Canvas geometry, inspector state and an independent Flow graph
do not belong here. `interactions` is retained but has **no runtime consumer or editing
commands**; its old action union is not an implemented interaction engine. See [FLOW.md](FLOW.md).

Saved/imported data goes through `migrateProject(raw, registry)`. It converts the original
format, advances schema migrations, validates project shape, upgrades known block versions,
normalises declared props and capability-bounded overrides, reconciles shared instances and
prunes invalid assets and unused shared sources. Valid unused media is retained. Unknown blocks
are retained with warnings. Page/section IDs must be valid and globally unique. Migration from
v4 adds an empty brand layer while preserving authored palettes, fonts and role styles.

Document shape changes require a version bump, type/schema changes, a migration registered in
`migrate.ts` and compatibility tests. Block field-shape changes require a block version and
`migrate(props, fromVersion)`. Do not silently reinterpret saved content.

## Commands and history

Persisted editor edits use `dispatch` in `editor/store/projectStore.ts`, which calls
`applyCommand` inside Immer. A batch is one atomic undo step. Rapid typing can coalesce within
one second; history is capped at 200 steps. Undo/redo use patches. Loading/migration are
separate lifecycle operations, not ordinary user-edit commands.

The reducer enforces rules including protected home pages, unique slugs, placement, shared
edits, asset checks and bounded theme/override values. Every reducer call parses the command
contract; internal project.reset is supported separately from external AI input. Declared field
bounds, select membership, nested shapes and repeater identities are enforced in core. Partial
safe URL typing survives storage; rendering resolves or safely falls back. Dangerous schemes
are rejected. UI controls are not the core invariant boundary.

Atomic rollback is supplied by Immer. Calling the mutating reducer on a plain document does
not roll back earlier mutations if a later check fails.

UI-only state lives in `editorStore`: active page, selection/slot/item, viewport, cameras,
view, panels, Interact mode and forced component states. Editor light/dark/system preference
is separately stored under `builder:editor-theme`, never in project history or exports.

## Shared sections

Instances reference `project.shared[sharedId]`; content and design live once on the source.
Instances mirror source type/variant/version for placement rules and keep local identity,
visibility and saved name. `resolveShared` supplies rendering/inspection content; Flow reads
sources separately to present them once.

Content, variant and design commands on an instance edit its source. Detach copies content and
design locally. Commands prune unused sources. New projects share pinned nav/footer blocks;
page creation reuses pinned sources by type. This is a general shared-section mechanism, not
a nested symbol system or saved block library. Multiple sources of one type have no explicit
default-source selection policy.

Exports inline shared content per page and copy each used block implementation once. Preserving
shared document sources in output is deferred, not current behaviour.

## Rendering and responsive geometry

Canvas and preview use PageRenderer. Generated Next/Vite apps import copied versions of the
same renderer and blocks. SiteRoot establishes a named `site` inline-size container and
theme/layout variables. PageRenderer filters hidden sections and supplies the link resolver.
SectionRenderer resolves shared content, defaults/assets/links, theme, backgrounds, layout
and scoped slot CSS, then calls the block.

Wrappers expose `id` and `data-section-id`. Backgrounds span the section; inner content uses
`--content-max`. The actual style cascade is in [DESIGN.md](DESIGN.md).

Canvas widths are 390, 768, 1280 and 1920 CSS pixels. Pan/zoom transforms the frame visually
without changing its layout width. Website responsiveness uses container queries and `cqi`.
Editor responsiveness is separate: a 4K workspace does not expand the website frame.
Both cameras use measured inspector occlusion via `shell/layout.ts`.

Common rendering does not prove complete behavioural parity. Navigation adapters differ,
Flow derives declared visible/default-resolved links; unknown visible export blocks fail
with diagnostics. Navigation regressions cover both targets; see [FLOW.md](FLOW.md) and [EXPORT.md](EXPORT.md).

## Assets and persistence

`editor/assets/importImage.ts` checks type, bytes, dimensions and size. Raster uploads are
decoded/re-encoded (WebP, JPEG fallback, at most 2000px); SVG has a separate sanitising path.
`asset.add` revalidates stored data, and load/export repeat relevant checks. Arbitrary data
URLs in content are not the upload interface. asset.remove refuses referenced assets, including
brand logos and declared defaults. Valid unused assets persist in Library and are omitted from
exports. Total encoded storage is capped at 25 MB; PDF/TXT/CSV/ZIP files at 2 MB each. File/video
records are consumed by link fields, not image fields. YouTube playback embedding is deferred.

ProjectRepository is asynchronous. IndexedDB (`luxe-builder`) is primary; localStorage is
fallback and legacy migration source. BroadcastChannel refreshes preview tabs. Load handling
preserves backups where storage permits. Autosave debounces 400ms into a serial latest-value
queue with revision-aware status. Visibility/unload trigger flush attempts; browser shutdown
cannot guarantee an asynchronous write completes. No accounts or server project storage exist.

## AI

AI supplies content or constrained actions, never executable code or arbitrary CSS.
`/api/ai-content` supplies fields applied through section.updateProps. `/api/ai-edit` uses
buildEditContext/parseEditResponse; the editor revalidates commands, tries them on a scratch
document and applies survivors as one undo step. Routes share Gemini/origin/rate-limit
handling. Limits are per server process. AI checks do not replace core invariants.

## Development and verification

For meaningful work: inspect implementation, explain its home and any decision, identify
schema/command/migration changes, and implement the smallest coherent version. Assess Canvas,
Inspector, Preview, Flow, Export, responsiveness, accessibility and relevant SEO/performance.
Add behavioural tests, verify supported widths/targets, update the owning contract and record
deferred work only in ROADMAP.

`npm run check` is required. CI also runs the production build, Chromium browser tests and
generated Next/Vite builds. These cover a starter and editor workflows, not exhaustive block
accessibility, interaction states, visual parity or SEO. Record checks actually run in
CHECKPOINT; keep ROADMAP free of completed-work history.

## Workspace metadata and direct text editing

**IMPLEMENTED (4 October 2026):** rail selection, Brief/Canvas/Flow view, dialog state and
inline text drafts belong to the editor. Brief currently derives only its page outline from
the document; its other content is labelled filler. It has no independent saved site model.
Personal notes are stored under `builder:notes:<projectId>` in browser storage, separate from
ProjectRepository, ProjectDocument, site history, AI context and export. Unavailable storage
falls back visibly to the current session. No account or collaboration service is implied.

Inline text editing resolves declared slot fields and shared content, addresses repeated items
by stable key, then issues `section.updateProps` through the existing dispatcher. Commit
re-resolves the latest content and rejects conflicting edits. It does not mutate rendered DOM.
The October 4 inline-editing/notes slice did not change schema. The October 6 revision adds
schema v5 brand/media metadata and closes core validation gaps; see the current checkpoint.

## Local workspace orchestration

New/Open/Duplicate/Delete and version restore drain autosave under an editor busy lock before
switching documents. Explicit browser-local versions live outside website data: at most ten
snapshots within a three-million-character budget, with visible quota/size failures. Restore
saves a before-restore checkpoint. Clipboard payloads are validated, use fresh instance IDs,
detach shared content and carry referenced assets; conflicting asset IDs refuse the paste.
Canvas renders all pages at actual viewport width; offsets/cameras remain transient. Selection
and in-page reorder identify the owning page. Cross-page dragging remains deferred.

## UI correction — 8 October 2026

Schema v6 adds bounded brand theme alternatives (palette pairs and base fonts). Migration from
v5 captures the authored theme; `theme.brand` switches alternatives, while `theme.update` keeps
the active snapshot current. Website component role styles and layout stay independent.
Styles is a contextual left panel; only its cards open the full-screen native Style guide
dialog. Select and colour picker portals remain inside an owning dialog so they receive input
in the native top layer. Closing restores focus. Canvas pages occupy a horizontal world row;
measurements include horizontal section coordinates and page-aware fit/reveal. Layers no longer
reorders sections; canvas reorder remains.
