# Flat editor redesign plan

## Purpose and boundary

Redesign the editor shell so it feels calm, direct and familiar to users of products such as
Shopify and Apple tools. The canvas remains the visual focus. Selection scope, affected content,
inheritance and shared-component impact must be understandable before a user changes a value.

This pass changes editor presentation and interaction composition only. It does not add block
features, alter project schema, restyle exported sites, replace the renderer or remove legacy
runtime compatibility. Site themes and `--editor-*` variables remain separate systems.

The full redesign has not started. Recent chrome corrections are its baseline. Owner decisions in
HANDOVER.md supersede earlier proposals.

## Product principles

- Use flat neutral surfaces, one selection accent, thin separators and restrained radius/shadow.
- Keep the four regions stable: project actions at top, structure at left, properties at right,
  viewport/camera controls at bottom, and the site canvas in the centre.
- Make scope explicit. Page, section, element and repeated item each have a clear title and parent
  path; destructive or reset actions appear only for their actual target.
- Prefer compact groups with plain labels over cards nested inside cards.
- Preserve context while editing an element: show its parent section in the breadcrumb, but show
  only controls that affect the selected element.
- Every pointer interaction has a keyboard path, visible focus and usable target size.

## Information architecture

### Top bar

Keep the compact OpenAI mark and blue Beta pill at the left, Canvas/Flow centred, and AI, preview
and export at the right. Project name and save state belong in the left panel heading. Remove ornamental containers and show state with text
plus icons where an icon alone could be ambiguous.

### Left panel

Use one flat navigation level for Pages, Structure and Add. Rows share a common height, indentation,
selection treatment and overflow menu. Prebuilt page/template creation buttons were removed at the owner's request; do not reintroduce them in this pass. Search/filter belongs in Add only when the
catalog warrants it; this redesign does not add search.

### Canvas

Use a quiet workspace background and a single frame edge. Section hover, section selection,
element hover and element selection use distinct but related treatments. Labels sit outside the
site content where possible. Toolbars attach consistently to the selected scope and never cover
the content being edited. Viewport and zoom controls remain in the bottom bar.

### Inspector

The header always contains the selected object's name and breadcrumb. Content and Design remain
the top-level tabs. Within a tab, controls are divided by separators and short headings rather
than independent cards. The element scope keeps parent block styles out of view. Shared-component
impact is a compact persistent notice. Advanced/destructive section actions live at the end of
section scope and cannot appear in element scope.

## Visual foundation

Define the editor tokens before changing components: neutral background/surface/border levels,
primary and muted text, accent and focus colours, danger colour, spacing steps, control heights,
radius levels and a minimal shadow scale. Use semantic token names and verify light/dark contrast
even if the first release keeps one editor theme. Establish one typography scale for labels,
controls, panel headings and project title.

Create shared primitives for button, icon button, input, select, segmented control, tab, row,
section heading, notice, tooltip and menu. Existing domain controls keep their command behaviour;
the primitives standardise visuals, focus states, disabled states and density.

## Implementation sequence

1. **Record the baseline.** Capture the starter and representative legacy pages at all four
   viewports plus page, section, element, hidden element, shared section and saving/error states.
   Record panel widths and the main workflows' click/keyboard paths.
2. **Foundation.** Replace editor tokens and introduce primitives without moving regions or
   changing behaviour. Convert one representative control of each kind, then finish the shell.
3. **Navigation and shell.** Flatten the top bar, left panel tabs/rows, canvas frame and bottom
   controls. Verify resizing and narrow desktop windows before inspector work.
4. **Inspector composition.** Recompose section and element headers, tabs, field groups, notices,
   inherited/reset states and destructive actions around the existing focused-editing contract.
5. **Selection chrome.** Align canvas hover/selection outlines, labels and contextual tools with
   the new hierarchy. Test long pages, dense repeated cards and hidden-element restoration.
6. **Polish and accessibility.** Complete hover/focus/pressed/disabled/error/saving states,
   tooltips, keyboard order, reduced-motion handling, contrast and minimum target sizes.
7. **Regression pass.** Compare baseline workflows and screenshots, run all unit/browser/export
   gates, and remove superseded styles only after every editor region has moved to the primitives.

Each step should be a reviewable commit. Do not combine token replacement, component movement and
behaviour changes in one change; visual regressions are much easier to isolate when these layers
land in order.

## Acceptance criteria

- A first-time user can identify the selected page/section/element, its parent and the scope of a
  change without trial and error.
- Selecting an element never mixes section controls into the same view, and returning to the
  section takes one obvious action.
- Content remains visible enough to judge while controls are edited; inspector groups do not bury
  the active fields below unrelated block styling.
- All editor controls have visible hover, focus, pressed, disabled and validation states; keyboard
  order follows the visual order and Escape follows the established element-to-section path.
- Save/saving/error, inherited/overridden, hidden/restorable and shared-impact states are visibly
  distinct without relying on colour alone.
- The editor has no unintended horizontal overflow at its supported desktop widths, and site
  canvas widths remain true 390, 768, 1280 and 1920 pixel rendering widths at any visual zoom.
- Existing project fixtures render and export identically before and after the redesign. The v4
  schema and command output remain unchanged.
- `npm run check`, `npm run build`, `npm run test:browser` and `npm run test:exports` pass.

## Review matrix

Review all combinations that materially change the UI: empty and long pages; section and element
selection; repeated-item selection; visible and hidden optional elements; shared and detached
sections; Select and Interact modes; all viewports; 50%, Fit and 100% zoom; saving, saved and failed
saves; keyboard-only use; and representative stable/legacy blocks. Use screenshots for layout comparisons and
browser assertions for behaviour. Add axe coverage during this phase rather than treating a visual
pass as an accessibility result.
