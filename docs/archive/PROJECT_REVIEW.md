> Historical assessment, not a current task list. Findings and test counts below were superseded. Start with [HANDOVER.md](../HANDOVER.md).

# Builder alignment review — 29–30 September 2026

> **Implementation status:** the baseline, focused element editing, v4 repeater identity,
> infrastructure corrections and regression gates described here are complete. The inferred
> LMSC/Luxe ports were removed after owner review and legacy discovery was restored. The next work is the editor-only
> [flat redesign plan](../FLAT_EDITOR_PLAN.md).

## Decision and scope

Keep the current architecture. The next investment should be coherent element editing and a
small, excellent block collection. Another rewrite, more style controls, and interaction-flow
expansion are not the next step. The first pass was a source review; the recommendations through
homepage integration have now been implemented.

Basis: the referenced “Rebuild Web Builder Architecture” conversation, current source and
project documentation. The retrieved conversation text is bounded; current code takes precedence
over historical claims. The two proposed homepages were subsequently supplied, decomposed and
verified in the browser. This still does not claim a completed accessibility audit; axe coverage
is part of the redesign plan.

## What exists now

- Schema v3 project document, migrations, validated commands, atomic batches and patch history.
- Separate ephemeral editor state, including selection, cameras, Interact mode and preview states.
- Pure block components and one rendering path reused by the canvas, preview and exporters.
- 39 registered definitions: 37 legacy and 2 stable reference blocks.
- All blocks participate in the declared slot/role styling contract; slots are no longer limited
  to the two reference blocks.
- Shared sections, structured internal link strings, derived Flow view, image ingestion,
  IndexedDB persistence, and AI actions translated to commands.
- Element-role styles, bounded overrides and per-section background/layout. The old v2 token
  and surface system is historical, not a system to reintroduce accidentally.

These foundations address the earlier monolithic-context and source-rewriting problems.
Do not equate legacy visual designs with legacy infrastructure: these blocks have already been
adapted to the current architecture.

## Verified editing gaps

### 1. Selection does not determine inspector scope

`src/editor/inspector/SectionInspector.tsx`: DesignTab renders ElementPanel followed by Block,
Elements, States, Background, Layout, reset, visibility and delete controls. The Content tab
does not use the selected slot at all. This directly explains the mixed scope the user reported.

Target: one explicit selection scope. A section shows section configuration; an element shows
its content and supported appearance controls. A breadcrumb such as “Hero / Primary button”
returns to the parent. Section reset/delete must not look like element reset/delete.
Keep the shared-component impact visible in both scopes.

### 2. Clickable slots are style targets, not full editing targets

`src/core/theme/slots.ts`: SlotDef declares label, role, repeats, controls, siteProps and variant.
It does not declare which field supplies content, optional visibility, or repeated-item identity.
`Canvas.tsx` selects a section first, then drills into the nearest data-slot on a subsequent click.

Extend the definition contract before writing inspector special cases. A slot should be able to
identify its relevant field(s), including a field inside a repeater. Validate those bindings
against the block fields. Keep selection in editor state and content updates in commands.
Do not infer content paths from DOM text or component-specific names.

### 3. Repeated elements are edited collectively

`repeats: true` means one style applies to every matching element; the overlay outlines all
matching slots. Clicking a card title therefore does not establish the identity of that card.

Recommended distinction: content targets one item; appearance defaults to all matching items.
Make “all cards” explicit. Before adding per-item styles or visibility, choose stable item
identity that survives reorder and deletion, with migrations if stored data changes.
Avoid persisting array-index-based style overrides.

### 4. Hover and hidden elements need a coherent editor model

Canvas hover tracks section IDs, not slot IDs. Selected-slot outlines exist; element hover
discovery does not. Section visibility exists, but generic per-element visibility does not.

Future hover outlines and labels belong in editor chrome. Selection must also be reachable
without precise pointer targeting. Hidden optional elements need an inspector/layers route to
restore them. Today the element list is filtered by what is rendered, so simply implementing
`display: none` would create an incomplete hide/restore experience.

Define visibility as a declared block capability. Optional actions should use their existing
content structure where possible; required elements should not gain a universal Hide switch.
Check layout collapse, semantics and exports, not just whether pixels disappear.

## Infrastructure work

1. **Localise canvas observation.** SectionInspector observes child-list mutations on the entire
   document body to discover slots, then queries the canvas. Move discovery/measurement behind
   a canvas-owned adapter and subscribe only to the relevant frame/section. Declared capabilities
   must remain discoverable even when an element is conditionally absent. This is an ownership
   and scaling concern, not a measured performance regression.
2. **Dependency enforcement — completed.** Focused import-boundary coverage now checks alias and
   relative-path imports across the architectural layers.
3. **Save ordering/status — completed.** Autosave uses a serial latest-value queue with
   revision-aware state and delayed/rejected repository tests. A repository interface still does
   not solve remote conflict resolution or concurrent edits.
4. **Measure rendering before optimising.** Several consumers subscribe to the whole project via
   useProject, and canvas measurement runs on project changes. Profile realistic long pages,
   repeaters and image-heavy content, then narrow subscriptions where evidence justifies it.
5. **Export acceptance gate — completed for the current scope.** CI and local scripts exercise
   browser workflows and install/build representative Next and Vite exports. Vite per-route
   prerendered HTML remains future publishing work.
6. **Version control — completed.** A baseline commit preserves the pre-migration state and the
   repository has a GitHub remote.

The existing important boundaries should stay: document → commands; renderer independent of
editor; AI → validated actions; Flow derived from the document; no arbitrary CSS injection.

## Legacy blocks and the two homepages

Retire from discovery before removing from runtime. `catalog.ts` currently includes all blocks
and only sorts stable definitions first. `factory.ts` also uses legacy variants for new pages.
Removing registry entries now would strand existing saved sections and break their export.

Recommended sequence:

1. Inventory the two homepages: sections, images/fonts and usage rights, repeaters, responsive
   changes, optional parts, stateful behaviour and intended edit points.
2. Port a header, hero and one repeated-content section first. Use these to prove content
   targeting, selection scope, mobile menu state and style inheritance.
3. Extract distinct reusable sections, not two monolithic homepage blocks. Preserve intentional
   visual differences; share low-level patterns only where their behaviour really matches.
4. Compose each homepage as project/template data using those definitions. A template is a
   composition, not a second renderer or a block that contains an entire page.
5. Once useful replacements exist, hide legacy designs from normal discovery and update starter
   compositions. Retain their IDs, implementations and migrations for saved projects.
6. Only remove compatibility code with an explicit conversion strategy and representative
   load/render/export tests. Do not silently convert user content to a “similar” new layout.

New-block acceptance: meaningful editable slots, supported controls only, bounded layout,
container responsiveness at all four viewports, long/empty content, different image ratios,
keyboard/focus behaviour, semantic headings, real destinations, shared-section editing,
undo/redo, reload and both exports. Defaults should be polished without requiring style overrides.
Do not use the legacy `!important` override strategy as an excuse to introduce new inline styling.

## Editor UI direction

The editor already has its own --editor-* tokens; preserve that separation from site themes.
Apply the user's flat-design direction to the tool, independently of whether a built site is
luxury, editorial or technical. This supersedes the old chat's recommendation to preserve the
current visual identity.

Aim for neutral surfaces, clear separators, restrained radius/shadow, readable labels and one
consistent accent for selection/action. Prefer predictable panel positions and compact grouped
controls over nested cards and floating surface decoration. Clarify information hierarchy before
changing colours. Keep the canvas visually dominant, with left structure, right selection
properties, top project actions and bottom viewport/camera controls.

Specific acceptance: a novice can tell what is selected, what a change affects, which values
are inherited, how to undo/reset, and whether a shared edit affects other pages. Typography,
spacing and contrast need browser review; this report does not claim the UI has been visually tested.

## Order of work

1. Baseline/version control, current documentation, save-lifecycle tests and boundary checks.
2. Agree the element/content/repeater contract and inspector scope using the proposed homepages.
3. Implement focused element editing and discovery; introduce visibility only with restoration.
4. Port the proving blocks, then compose both homepages and replace starter choices.
5. Apply a flat editor UI pass on the settled interaction structure.
6. Add visual/accessibility/export regression gates; then publishing metadata and export preflight.

Keep interaction bindings, editable Flow wiring, more effects, marketplaces, accounts and other
framework exporters parked. They do not resolve the current block-quality and editing problems.

## Verification and limits

- `npm.cmd run check`: passed lint, TypeScript and 409 tests across 17 files.
- `npm.cmd run build`: passed for the builder.
- `npm.cmd run test:browser`: passed one-click focused editing, item targeting, element
  hide/restore, save/reload and responsive overflow checks at all four viewports.
- `npm.cmd run test:exports`: generated, installed and built the restored starter project for both
  Next and Vite.
- A full automated accessibility audit remains part of the flat redesign acceptance plan.
