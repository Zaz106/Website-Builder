# Website Builder handover

Updated 30 September 2026. Read this first when continuing in a new chat, then inspect current source and Git status. This is context, not authorization to start every planned task.

## Start a new chat

Paste this message into a new chat attached to this project:

> Continue the Website Builder project at `C:\Business Projects\builder component`. Read `AGENTS.md`, `docs/HANDOVER.md` and `docs/README.md`, then inspect Git status and the files relevant to my request. Preserve existing work and follow the documented architecture. Current source and my latest instructions override archived proposals. The editor visual refresh is implemented; read docs/EDITOR_DESIGN.md. Do not invent ports of supplied websites or reintroduce removed features. My next request is: [describe the work here].

## Project and baseline

- Workspace: `C:\Business Projects\builder component`.
- GitHub: https://github.com/Zaz106/Website-Builder.git; the starting application baseline was `f6e5746` on `main`. The visual refresh is local working-tree changes; inspect Git status before continuing.
- Latest application commit before documentation cleanup: `3ba5508` (Fast Refresh dependency correction). Earlier fixes: `6064986` hover clearing, `7f5f84e` chrome alignment, `bd9df08` element controls, `1ca15e6` restored legacy blocks.
- Stack: Next.js 16.5.3, React 19, TypeScript, Zustand editor stores, Immer command history, Zod validation. Check package.json for exact installed versions.
- Project schema is v4 (`src/core/project/types.ts`). IndexedDB stores projects locally; there are no accounts or server project persistence.
- The builder composes pure React blocks and exports actual Next.js or React + Vite projects. Canvas, preview and export share the renderer.
- The editor visual refresh is implemented: light/charcoal themes, a remembered toggle beside AI, blue Export, shared sizing/tokens and readable Reset/Remove actions. Lucide is confirmed by the owner; the temporary Phosphor comparison has been removed. Surfaces use pure neutrals, with Export blue (#006fce) shared by all accents and subtle blue hovers. Buttons stay flat with quiet borders. Canvas backgrounds are muted white / lighter charcoal. Layers adopts Add typography; headings use the same Instrument Sans style. Content and Design are separated; Visibility groups are last on Design. Follow-up soft-control polish rounds the canvas junction, enlarges sliders, puts field focus on the border, and distinguishes outlined controls from borderless red/yellow actions. Block renaming is removed; saved names are still displayed. All reset actions now share ResetButton, and dark chrome uses #4c9ffe with matching hover/focus tokens; the approved light palette is unchanged. Read EDITOR_DESIGN.md for responsive and component-extension rules.

## Owner's product direction and settled decisions

Priorities are block quality, easy direct element editing, clean scalable architecture, and a polished, readable editor with restrained depth. The built website's design and the editor's appearance are separate concerns.

- Clicking a declared element selects its block and element in one click. Element scope shows its own content/design controls; block controls must not crowd it.
- Keep a compact parent breadcrumb. Do not restore chunky “Back to block” buttons or “Done” links.
- Hidden optional elements must be easy to restore with the Elements eye controls. Required elements do not automatically get a universal hide switch.
- Use direct colour pickers and the existing full font menu. Show actual site font names rather than “Site heading” in the font dropdown.
- Nav/footer logos support uploaded images, the existing logo size slider and a compact Remove action identical to background image removal.
- Header/grid share one height token (60px normally, growing together with enlarged text). Preserve the current separate OpenAI mark/Text source from f6e5746 and blue Beta badge. Do not restore the older Combine proposal.
- Project name/save state belong in the left panel heading. Header contains branding, Canvas/Flow, AI, Preview and Export.
- Prebuilt page/template buttons were removed. Do not reintroduce them as part of redesign.
- Block outlines use a clean 2px outside border, no offset gap/shadow underlay. Hover takes priority over block selection; element selection has its own outline. No white hover text labels.
- Scrolling/panning/zooming clears the hover outline; deliberate pointer movement performs the next hit test. The camera subscription effect retains `[hitTest]` to avoid the previously observed Fast Refresh dependency-array-size warning.
- Corners start linked; different stored corner values remain independent.
- Image filters were removed from normal controls. Bounded tint colour/strength were added; background overlay uses 1% increments.
- Structured link editing is useful but too complicated. Keep its model; simplify its UI only through a deliberate plan.
- Responsive sizing needs a considered plan (4px spacing scale, rem/clamp/container units). Generic image width controls may conflict with content width and grids; this remains open.

## Blocks and supplied website sources

The catalog retains legacy definitions and the two reference blocks, with declared element roles and field bindings. Repeater items have stable `_key` identities; clicked item content edits one item, while a repeated slot's appearance applies to all matching elements. Shared nav/footer edits affect every instance.

The owner supplied `C:\Business Projects\lmsc` and `C:\Business Projects\luxe` as possible homepage sources. Earlier ports guessed their implementations and were rejected. Those inferred blocks/templates were removed and legacy discovery/starter composition restored. Future sections must be deliberately selected from actual source or authored with the owner; never approximate a supplied design and call it a faithful port. Preserve existing variant IDs/runtime compatibility when retiring catalog choices.

## Architecture rules and entry points

Read AGENTS.md every new session. Read local Next guides in `node_modules/next/dist/docs/` before Next-related code changes.

- `src/core/project`: framework-neutral source-of-truth document, schema, migrations, assets, shared components and flow.
- `src/core/commands`: all persisted edits through validated commands; atomic undo/redo. Schema changes require migrations.
- `src/core/theme/slots.ts`: bounded role/element controls, validation and scoped CSS. `docs/DESIGN.md` describes the current contract.
- `src/blocks`: pure components and definitions exported verbatim. No Next/editor/export/Zod/Zustand/Immer imports. Use site CSS variables and container queries.
- `src/renderer`: shared rendering for canvas, preview and export.
- `src/editor/inspector`: selection-scoped content/design controls. `ImageControl` must follow `BackgroundControls` removal styling.
- `src/editor/canvas/Canvas.tsx`: hit testing, measurement, camera subscription and element hover. `SelectionOverlay.tsx` owns section/selection chrome.
- `src/editor/shell` and `src/editor/editor.css`: header/panels and editor tokens; keep header height and root grid synchronized.
- `src/editor/persistence`: serial autosave queue and revision-aware status.
- `src/export`: copies runtime code and creates export templates. Keep it independent of editor state.
- AI generates field content or validated commands, never executable code/CSS.

Raster uploads are size/type/dimension checked and re-encoded. SVG has a separate sanitisation path and stored-asset validation. Never accept unsanitised SVG or arbitrary data URLs from content fields.

## Validation and honest limits

Visual-refresh validation on 1 October 2026: `npm run check` passed lint, typecheck and 310 tests across 16 files. Browser checks passed the existing 3 interaction tests plus 14 theme/layout/image/alignment/tab/control/responsive/DPI scenarios (17 total). Production and both generated Next/Vite export builds passed. Theme tests cover pre-hydration preference, unavailable storage, open portals, cross-tab preview, unchanged site/history, desktop widths, 200% text and stable collapsed/Auto–Reset geometry. The 1440–1920px baseline retains its 60px header and 280/320px panels; responsive tokens tighten small windows and grow modestly above 1920px, with caps at 4K. Camera fit/selection use measured inspector geometry; resizing preserves zoom. Browser coverage includes 1024×600, 1024×768, 1280×720, 1440×900, 1920×1080, 2560×1440, 3840×2160 and 1×/2× pixel density. These are emulated browser checks, not physical-monitor comfort measurements.

Run `npm run check` before finishing any task (AGENTS.md requirement). Use `npm run build`, `npm run test:browser` and `npm run test:exports` where the change warrants them. On PowerShell, `npm.cmd`/`npx.cmd` may be needed. Preserve user changes, inspect remote updates before pushing, and never force-push over collaborators.

The old alignment review's counts and gap list are historical. There is no completed comprehensive axe/Lighthouse/visual regression audit. Image tint uses a pseudo-element and requires wrapper markup; verify affected slots, stacking, radius and exported output before expanding or claiming universal support. Check actual browser behavior for hover changes; unit tests alone do not prove visual correctness.

## Next work

1. Address any concrete regressions the owner reports first.
2. Use `EDITOR_DESIGN.md` for new editor features. The bottom toolbar keeps its density; at narrow desktop widths it wraps to avoid the inspector. Site styling remains separate from editor preferences.
3. Keep Lucide (owner confirmed). Review neutral surfaces, flat controls and 16px floating-panel clearances against `EDITOR_DESIGN.md`.
4. Improve blocks deliberately once the owner chooses sections/designs; validate content editing, optional visibility, responsiveness and exports.

Responsive sizing, link simplification and image sizing remain in `OPEN_DESIGN_DECISIONS.md`. Publishing metadata/preflight, crawlable Vite routes, accessibility/performance budgets and other future capabilities are parked in `ROADMAP.md`. No new feature work is implicitly authorized by this handover.

## Keeping this handover useful

After each meaningful task, update implemented behavior, unresolved issues and validation evidence here. Use Git history for detailed chronology. Do not append whole chat transcripts or duplicate specialist docs. Archive obsolete proposals instead of allowing them to masquerade as current instructions.
