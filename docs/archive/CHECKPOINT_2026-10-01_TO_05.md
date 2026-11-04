> **HISTORICAL RECORD — archived 5 October 2026.** Preserves the 1 October audit,
> 4 October delivery and 5 October planning review. Archiving this record does not
> close its unresolved findings. See [the active checkpoint](../CHECKPOINT.md) for
> current status and [ROADMAP](../ROADMAP.md) for the pending queue.
> Original wording and dated evidence are retained; relative links were relocated.

# Repository checkpoint

## Planning recheck — 5 October 2026

**SOURCE AUDITED; NO NEW APPLICATION IMPLEMENTATION IN THIS PASS.** The owner requested
mapping/review before another substantial implementation. The 4 October workspace below
remains the actual working-tree implementation, with the feedback now specified in
[WORKSPACE_REVISION.md](../WORKSPACE_REVISION.md). [ROADMAP.md](../ROADMAP.md) owns the revised queue:
contract/navigation repairs → workspace revision → approved portfolio blocks → general Header
and Flow/mobile states → Hero → remaining page library. The earlier next-order list below is
historical context, superseded by this plan. Inspect Git status; existing changes are uncommitted.

**Confirmed decision:** one shared brand with shared light/dark logos, up to three font families
and up to three named colour schemes. This does not exist in schema v4 yet. Its representation,
legacy light/dark mapping and migration must be settled before coding. Settings/service tabs,
Library asset kinds and multipage Canvas are likewise pending, not silently implemented.

### Pre-Header defects remain open

Six temporary targeted tests reproduced current defects, then the test file was removed:

1. Normal dispatch persists a select value outside the block's declared options.
2. Field sanitization retains a number outside min/max and text beyond declared max length.
3. Page creation accepts a duplicate page ID and the resulting document passes the schema.
4. Flow emits a secondary-action link even when its controlling visibility flag is false.
5. Flow considers a hidden destination section a valid anchor.
6. A missing field's default internal link bypasses the supplied destination resolver.

These passing reproductions confirm defects, not fixes. Source review also confirms the
normal-dispatch command-schema gap (internal reset needs explicit treatment), inconsistent
variant override cleanup, incomplete root capability enforcement, Preview modified/new-tab
click behavior, Vite cross-page hash coordination, copied-page self-link policy, and export
silently dropping unknown blocks. Repair the existing systems, not replace their models.

### Newly relevant dependencies

- Loader pruning removes unused image assets. Change retention and add reference-aware remove
  commands before a real asset Library. Existing processing supports sanitized SVG as well as
  raster images; generic files/videos/YouTube references require deliberate new asset kinds.
- SiteTheme currently has light/dark palettes, heading/body base fonts and typography roles;
  there is no shared brand-logo/three-scheme model. Current font validation/collection uses
  a fixed catalog; a picker alone will not support newly selected families across export.
- ProjectRepository already supports local list/load/save/remove, but UI lifecycle actions,
  queued-save coordination and durable versions are not implemented. Undo is session history.
- Right Inspector still exposes global settings when nothing is selected. The revision keeps
  global brand controls in Styles and local component/layout controls in the right Inspector.
- Canvas measurement, selection and drag use one active page frame. Multipage presentation
  can remain editor state and reuse PageRenderer, but all geometry must become page-aware.
- The catalog contains 39 variants: two stable contract examples and 37 legacy variants.
  This is not a production quality/accessibility certification. Accounts/hosting/CMS/forms
  and collaborative notifications do not become real merely by adding settings categories.

### Validation for this pass

- `npm run check`: lint and TypeScript pass; **315 unit tests across 18 files pass**.
- Six temporary defect reproductions pass as described above; none was retained as a misleading
  regression test asserting broken behavior.
- Application code was not changed. Browser/app/export-build results below belong to the
  4 October implementation pass and were not rerun for this documentation-only update.

## Workspace implementation — 4 October 2026

## Current handover: workspace before production blocks

**IMPLEMENTED in the working tree:** a focused editor workflow pass. This follows the original
source audit retained below; it is not a new block release or a rewrite of the application.
Read current Git status before continuing. The original audit commit does not identify these
uncommitted changes.

### Delivered

- Persistent left tool rail: Site, Layers, Styles, Library, with an upward account menu. The
  adjacent panel replaces the old Pages/Layers/Add tabs and retains name/save status and tools.
- Brief / Canvas / Flow / AI header. Brief contains labelled filler and the actual page outline;
  Flow retains its existing derived graph; AI opens the existing site-edit/content assistant.
- Outlined icon actions for site settings, Share, Preview and theme. Site settings currently
  opens the existing global Styles controls. Export remains the real Next/Vite download menu.
- Account menu includes Profile details, Upgrade plan, Manage account, Help and disabled Log
  out. No account, billing, publication or collaboration service has been invented.
- Replacement picker overlays the right inspector; insertion remains beside Library. The
  covered inspector is inert while replacing. Camera geometry continues measuring its bounds.
- Layers expand declared semantic elements. Section reorder, shared/pinned indicators,
  visibility and selection remain available.
- Double-click on an explicitly bound text/textarea/link label opens canvas text editing.
  Save or Ctrl/Cmd+Enter commits; Escape cancels. It uses stable repeater keys, shared resolution,
  conflict detection and the existing content command/undo. Compound bindings, rich-text marks
  and legacy slots without content bindings still use the Inspector.
- Zoom percentage dropdown replaces the adjacent minus/plus buttons. Existing gestures,
  keyboard shortcuts, Fit, viewport controls and Interact remain.
- Personal notes can be added/deleted and persist by project ID in this browser. Storage
  failures visibly retain notes only in-session. These notes are excluded from site history,
  AI context and export. They are not shared comments or anchored annotations.
- Native dialogs isolate workspace actions from site shortcuts. Menus gained icons, disabled
  states, arrow/Home/End navigation and Escape focus return. The development badge is disabled
  because it otherwise covers the account control (production is unaffected).

### Architectural impact

The project document remains schema **v4**, with no new data model, command type or migration.
No block/renderer/export implementation or dependency was changed. All new site-content edits
use `section.updateProps`. Rail/view/dialog/draft state stays in the editor; notes are separate
workspace metadata (`builder:notes:<projectId>`). Existing command-validation and Flow parity
findings below are still open. This UI work does not claim to repair them.

Canvas and Inspector now have additional entry points to the same content/style operations.
Preview/export retain the same renderer and intrinsic runtime. Flow remains derived and
read-only. The workspace pass adds no SEO fields, hosting, inline rich-text editor or real-time
AI/collaboration protocol. Responsive generated-site rules and container queries are unchanged.

### Validation

- `npm run check`: lint/typecheck pass; **315 unit tests across 18 files**.
- `npm run test:browser`: **23 browser tests pass**, covering the previous workflows plus the
  rail, Brief/Flow, account/share, local notes/reload/storage failure, text save/cancel/undo,
  repeated text, Layers and replacement placement. Existing suites exercise both themes,
  editor widths from 1024 to 3840, short height, 1x/2x density and all four site viewport presets.
- `npm run build`: pass.
- `npm run test:exports`: generated Next and Vite builds pass. The existing one-page export
  fixture limitation remains; this is not comprehensive cross-target visual/a11y certification.
- Playwright screenshots were inspected for the updated shell. The in-app Browser connection
  failed to initialise; verification used the repository's real-browser suite instead.

### Next order and decisions

1. Finish any owner feedback on the workspace, then stabilise required validation/link contracts.
2. Inspect and approve the portfolio designs from “Plan portfolio site and blocks”; implement
   those native reference blocks with a static accent, one coherent component at a time.
3. Build general Header v1, verify its derived Flow links and accessible responsive menu states.
4. Production Hero v1, then the page-order library using lessons from the portfolio.

Tailwind is a possible **authoring** option, not a user-facing CSS escape hatch. First trial one
permitted external component against tokens, slots, container sizing and both export targets.
Do not introduce a second block contract or add a broad dependency pipeline pre-emptively.
Relume's published licence restricts redistribution/competing libraries; importing its source
into this builder needs applicable permission. Review other sources per component. Relume
itself advertises Figma/Webflow/React exports, so hosting lock-in was not confirmed.

Figma and Webflow are separate exploratory adapters, not existing export options. Native
editable output requires deliberate mappings; neither Tailwind nor arbitrary React JSX grants
that automatically. All deferred work, including account-backed comments, Brief generation,
live AI activity and staged hosting/file export, is queued in [ROADMAP.md](../ROADMAP.md).
The recommended live AI presentation is a transient activity summary plus highlights of the
actual affected elements; any cursor should identify the assistant and accompany validated
commands, with cancellation/conflict semantics and coherent undo defined first.

External references checked 4 October 2026:
[Relume exports](https://www.relume.ai/export),
[Relume licensing](https://www.relume.ai/legal/licensing-agreement),
[Tailwind responsive/container queries](https://tailwindcss.com/docs/responsive-design),
[Figma Plugin API](https://developers.figma.com/docs/plugins/),
[Webflow Designer API](https://developers.webflow.com/designer/reference/introduction).

---

The audit below is historical evidence. Its proposed Header-first order is superseded by the
current order above. Its unresolved implementation findings still apply unless explicitly
closed in a later checkpoint; historical documentation-only scope does not describe this pass.

## Historical repository audit — 1 October 2026

Audited application commit: `405ed4ce7ddb1dcd4f60fb509c580153545e4664` on `main`
([GitHub snapshot](https://github.com/Zaz106/Website-Builder/tree/405ed4ce7ddb1dcd4f60fb509c580153545e4664)).
The local working tree was clean and matched GitHub before documentation edits.

**Recommendation: keep the architecture and current UI.** The main boundaries survived the
recent refresh. Stabilise field validation and link/Flow parity, then build one production
header on the existing primitives. That audit changed documentation only; findings below
remain implementation work, not claims of repaired code.

## 1. What exists today

Next.js 16.3.6/React 19 editor; framework-neutral schema-v4 document; typed commands and an
Immer-backed atomic history store; separate editor state; IndexedDB persistence; portable
React blocks; shared Canvas/Preview/export renderer; Next and Vite source exports. AI proposes
content/actions translated into commands. No independent persisted Flow graph was found.

The catalog has **39 registered variants: 37 legacy and two stable contract examples**
(`hero-media`, `features-cards`). Stable is a catalog label, not a production quality audit.
Current nav-a/nav-b display comma-separated text in spans; nav-a's CTA is a div. Neither has
real configurable destinations or a mobile menu. A production header is substantive block
work, not a visual reskin. [Sources](../../src/blocks/nav/nav-a/NavA.tsx),
[registry](../../src/blocks/registry.ts).

## 2. Architecture drift and stabilisation priorities

**A. Validation is weaker than the promised command/field contract.** UI dispatch calls the
reducer without commandSchema parsing. The reducer sanitises prop shapes/URLs but accepts
unknown select values, out-of-range numbers, excess collection items and malformed nested
scalar values. HTML control bounds and AI checks do not cover every ingress. Project schema
checks slug uniqueness but not page/section ID uniqueness; caller-supplied create/duplicate IDs
are not consistently collision-checked. `project.reset` is also absent from the external
command schema, so adding schema validation blindly to dispatch would break Restart.
Repair the shared validation boundary deliberately, with compatibility and atomicity tests.
[Store](../../src/editor/store/projectStore.ts), [fields](../../src/core/blocks/define.ts),
[schema](../../src/core/project/schema.ts), [commands](../../src/core/commands/schema.ts).

**B. Flow can disagree with rendered behaviour.** It scans raw props, whereas rendering merges
declared defaults and applies visibility. For example, `hero-media.showSecondary = false`
does not stop a saved secondary link contributing an edge. Hidden sections and hidden shared
instances also affect reachability. Missing default links can disappear from the graph; unused
props can appear in it. Hidden destination anchors are considered present although not rendered.
Repair the projection and destination checks before depending on it for the Header or preflight.
[Projection](../../src/core/project/flow.ts), [renderer](../../src/renderer/PageRenderer.tsx).

**C. Navigation adapters differ.** ID-based page/section links already survive slug changes.
However, Preview intercepts internal links without complete modifier/new-tab handling; Vite
does not coordinate rendering and scrolling for cross-page hashes. Duplicating a page copies
original link targets while replacing section IDs. Define expected semantics and test direct
loads/back/forward across both export targets rather than introducing a new link model.
[Links](../../src/core/blocks/links.ts), [preview](../../src/editor/preview/PreviewApp.tsx),
[templates](../../src/export/templates.ts), [duplication](../../src/core/commands/apply.ts).

**D. Some renderer/definition guarantees are partial.** Missing/wrong-shaped scalar or repeater
values take default-return paths that skip asset/link resolution. `design.root` flags hide
controls, but sanitisation only receives slot definitions; background rendering does not enforce
its capability flag. `section.setVariant` sanitises overrides, while the occupied-slot branch
of `section.add` does not. Keep these repairs in the existing resolver/command paths.
[Content](../../src/core/blocks/define.ts), [overrides](../../src/core/theme/overrides.ts),
[section renderer](../../src/renderer/SectionRenderer.tsx), [reducer](../../src/core/commands/apply.ts).

**E. Export is structurally shared, not a complete parity/quality guarantee.** Unknown blocks
show placeholders in the editor but are silently omitted from exports. There is no preflight.
Shared source content is inlined per page, though component code is copied once. Vite is a
client-rendered SPA with browser-updated metadata, not crawlable per-page HTML. Treat these
as declared limits and ordered work, not reasons to replace the renderer.
[Exporter](../../src/export/buildExport.ts), [contract](../EXPORT.md).

No ad hoc persisted project mutations were found in the inspected editor edit paths: controls,
selection actions, drag/drop, AI application and shared edits dispatch commands. The refresh
keeps appearance preferences outside project state. The above findings concern incomplete
guarantees inside the architecture, not a second website-state system introduced by the UI.

## 3. Flow and block readiness

Safe to reuse now:

- LinkTarget parsing/formatting and page/section ID references; no new storage abstraction needed.
- Shared-section source/instance/edit/detach model with command history.
- Field-driven content controls, one-level repeaters, stable `_key` item editing, image assets.
- Eight bounded style roles, named slots, site inheritance, reset and boolean slot visibility.
- Common renderer and real-width container queries independent of camera zoom.
- Declared behaviours, forced preview states and Interact mode: already implemented.

Minimum work before calling Header v1 production-ready:

- Complete validation and link/Flow corrections above, with navigation regression coverage.
- A real nav-item link repeater, home-linked image/text logo, bounded logo sizing, zero/one/two
  CTAs and semantic slot declarations. These mostly use existing primitives.
- Choose CTA representation explicitly. Two optional named links support independently styled
  actions today; repeated-slot appearance is shared across all items. Avoid a general per-item
  style engine just for two buttons.
- Implement the burger/panel in the block with keyboard/focus/ARIA and declared preview states.
  Existing editor state support is sufficient; no overlay or automation engine is required.

Not implemented: arbitrary capability composition, generic layout-container slots, independent
repeater-item styling, nested reusable components, executable interaction ports, dependency
manifests or full semantic width presets. None is automatically a Header prerequisite.
Existing logo size is a font-size-driven `3em` image width, not a dedicated sizing primitive.

## 4. Documentation reconciliation

- **Mostly current:** DESIGN's v4 roles/slots and EDITOR_DESIGN's refreshed presentation.
  DESIGN overstated unbreakability and omitted capability/inheritance limits; corrected.
- **Mixed current/stale:** ARCHITECTURE described real foundations alongside a second, obsolete
  object-link migration proposal, illustrative ports/states that did not exist, an asset.remove
  command that does not exist, and overly strong save/export guarantees. Replaced with the
  implemented contract; FLOW and EXPORT now own their details.
- **Mostly current, with misleading instructions:** BLOCKS had valid definition examples but
  mandated repeaters for optional CTAs despite its boolean-based reference, implied full field
  validation, described resolved uploads incorrectly and prescribed section roots for nav/footer.
  Corrected while preserving the authoring guide.
- **Stale:** ROADMAP still made the completed flat refresh and light theme future work. Replaced
  with the single future queue. Root/docs READMEs now link to current owners.
- **Duplicated/stale context:** HANDOVER mixed commit chronology, local-change claims and contracts.
  Archived the prior text and reduced it to continuation guidance. FLAT_EDITOR_PLAN is retired;
  OPEN_DESIGN_DECISIONS is consolidated into ROADMAP. Old paths are explicit legacy pointers.
- Existing archive/legacy material is retained as historical evidence. It must not drive new
  architecture. No ADR was needed because this pass did not introduce a runtime design decision.

Hierarchy: root README → docs/README → ARCHITECTURE, DESIGN, BLOCKS, FLOW, EXPORT and
EDITOR_DESIGN. ROADMAP owns pending work; this file owns the dated audit. HANDOVER is a pointer.

## 5. Legacy systems and restructuring candidates

Keep legacy blocks registered for saved projects; retire only with migration. Remaining legacy
mechanisms include commaList/numbered fields, coarse radius/button compatibility helpers and
inline styles, original-format/schema migrations, the localStorage fallback, SlotStyle alias,
and unused InteractionBinding storage. Legacy FAQ click-divs and fixed answer heights are not
accessible interaction references. The CTA form is demonstration behaviour, not a wired service.

Largest mixed-responsibility files at this commit:

- `core/theme/slots.ts` — 799 lines: controls, roles, validation and CSS emission. Consider small
  internal modules behind the existing API when extending capabilities.
- `core/ai/edit.ts` — 668: context, prompt and reply translation. Separate those when changed.
- `editor/inspector/SectionInspector.tsx` — 658: block/element design, shared actions and states.
- `editor/inspector/FieldControl.tsx` — 485: scalar, link, rich-text and repeater controls.
- `core/commands/apply.ts` — 467: several domains, but a useful single mutation entry point.

Large shared CSS files are not themselves evidence of a boundary failure. Extract cohesive
helpers as features touch them; do not undertake a general rewrite.

## 6. Tests and checkpoint evidence

Fresh local checks on 1 October 2026:

- `npm run check`: passed lint, TypeScript and **310 tests in 16 files**.
- `npm run build`: passed.
- `npm run test:browser`: **17 passed**, including editor workflows, four canvas widths,
  responsive chrome through 4K and emulated 2x density.
- `npm run test:exports`: passed the fixture test and both generated Next/Vite builds.
  Next emitted the existing nested-lockfile/workspace-root warning; compilation succeeded.

CI already runs all four gates. The risk is breadth, not absent CI: generated build fixtures
exercise a one-page starter; browser tests concentrate on editor interactions/themes. No
comprehensive block/state matrix, cross-target navigation/anchor browser suite, screenshot
parity, axe or Lighthouse gate exists. Registry SSR tests do not prove responsive layout or
keyboard behaviour, and directive checks do not measure client bundle size.

This was an architectural source review plus existing automated gates, not an exhaustive
security/accessibility audit or visual certification of every legacy block. No app code/schema
changed, so no implementation tests were added merely to mirror documentation edits.

## 7. Next development sequence

Checkpoint/docs → validation and link/Flow stabilisation → Header v1 → derived Header Flow
integration → complete responsive/mobile states → Hero v1 → continue down the page.
The header is not production-complete before its mobile/keyboard checks. Each step is a small
implementation with relevant commands/migrations, tests and documentation; see the dependency
and acceptance detail in [ROADMAP.md](../ROADMAP.md).
