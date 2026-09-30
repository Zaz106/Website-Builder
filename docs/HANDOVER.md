# Website Builder handover

Updated 30 September 2026. Read this first when continuing in a new chat, then inspect current source and Git status. This is context, not authorization to start every planned task.

## Start a new chat

Paste this message into a new chat attached to this project:

> Continue the Website Builder project at `C:\Business Projects\builder component`. Read `AGENTS.md`, `docs/HANDOVER.md` and `docs/README.md`, then inspect Git status and the files relevant to my request. Preserve existing work and follow the documented architecture. Current source and my latest instructions override archived proposals. The full flat editor redesign has not started. Do not invent ports of supplied websites or reintroduce removed features. My next request is: [describe the work here].

## Project and baseline

- Workspace: `C:\Business Projects\builder component`.
- GitHub: https://github.com/Zaz106/Website-Builder.git; current work has been committed and pushed to `main`.
- Latest application commit before documentation cleanup: `3ba5508` (Fast Refresh dependency correction). Earlier fixes: `6064986` hover clearing, `7f5f84e` chrome alignment, `bd9df08` element controls, `1ca15e6` restored legacy blocks.
- Stack: Next.js 16.3.6, React 19, TypeScript, Zustand editor stores, Immer command history, Zod validation. Check package.json for exact installed versions.
- Project schema is v4 (`src/core/project/types.ts`). IndexedDB stores projects locally; there are no accounts or server project persistence.
- The builder composes pure React blocks and exports actual Next.js or React + Vite projects. Canvas, preview and export share the renderer.
- Full flat editor redesign is still a plan. Recent polish and interaction repairs do not constitute completion of it.

## Owner's product direction and settled decisions

Priorities are block quality, easy direct element editing, clean scalable architecture, and a flat editor inspired by Shopify/Apple. The built website's design and the editor's appearance are separate concerns.

- Clicking a declared element selects its block and element in one click. Element scope shows its own content/design controls; block controls must not crowd it.
- Keep a compact parent breadcrumb. Do not restore chunky “Back to block” buttons or “Done” links.
- Hidden optional elements must be easy to restore with the Elements eye controls. Required elements do not automatically get a universal hide switch.
- Use direct colour pickers and the existing full font menu. Show actual site font names rather than “Site heading” in the font dropdown.
- Nav/footer logos support uploaded images, the existing logo size slider and a compact Remove action identical to background image removal.
- The header is 52px and the root grid row must match it so side panels do not overlap. OpenAI.Combine from @lobehub/icons is size 28; Beta is blue with increased padding. The installed Combine API has no `type="color"` prop.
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

Latest required check passed lint, typecheck and 310 tests across 16 files at `3ba5508`. Browser suite passed 3/3 for the preceding interaction corrections; production build passed at `7f5f84e`. Both generated Next/Vite exports built at `bd9df08`. These are recorded runs, not claims that every later commit reran every gate.

Run `npm run check` before finishing any task (AGENTS.md requirement). Use `npm run build`, `npm run test:browser` and `npm run test:exports` where the change warrants them. On PowerShell, `npm.cmd`/`npx.cmd` may be needed. Preserve user changes, inspect remote updates before pushing, and never force-push over collaborators.

The old alignment review's counts and gap list are historical. There is no completed comprehensive axe/Lighthouse/visual regression audit. Image tint uses a pseudo-element and requires wrapper markup; verify affected slots, stacking, radius and exported output before expanding or claiming universal support. Check actual browser behavior for hover changes; unit tests alone do not prove visual correctness.

## Next work

1. Address any concrete regressions the owner reports first.
2. Review and refine `FLAT_EDITOR_PLAN.md` against the settled decisions above before implementation. Capture browser baselines and validate shell/inspector hierarchy, keyboard paths and responsive desktop windows.
3. Implement the approved flat editor plan in small stages: tokens/primitives, shell/navigation, inspector, selection chrome, accessibility/polish and regression review.
4. Improve blocks deliberately once the owner chooses sections/designs; validate content editing, optional visibility, responsiveness and exports.

Responsive sizing, link simplification and image sizing remain in `OPEN_DESIGN_DECISIONS.md`. Publishing metadata/preflight, crawlable Vite routes, accessibility/performance budgets and other future capabilities are parked in `ROADMAP.md`. No new feature work is implicitly authorized by this handover.

## Keeping this handover useful

After each meaningful task, update implemented behavior, unresolved issues and validation evidence here. Use Git history for detailed chronology. Do not append whole chat transcripts or duplicate specialist docs. Archive obsolete proposals instead of allowing them to masquerade as current instructions.
