# Design contract

Current implemented guidance. Read before changing inspector Design controls or section overrides. Source takes precedence if this summary drifts.

## Current system (schema v6)

Declared elements (headings, body text, pills, links, buttons, cards, images), backgrounds and
layout can be styled through bounded controls. This constrains values; it does not by itself
guarantee every combination is responsive or accessible. Test each production block.

### Elements and roles

- A block marks each stylable piece with `data-slot="<name>"` and declares it in
  `design.slots` (`src/core/theme/slots.ts`, `SlotDef`):
  `{ label, role, fields?, visibility?, repeats?, controls?, siteProps?, variant? }`.
- **Roles** are `heading`, `subheading`, `body`, `pill`, `link`, `button`, `card`, `image`.
  `ELEMENT_ROLES` lists each role's props, narrower bounds and the fallback the inspector shows
  while nothing is set. `ELEMENT_PROPS` defines each prop once: label, control (enum, number,
  colour, corners, point) and the CSS it produces.
- `controls` narrows a slot to some of its role's props (a logo doesn't get alignment).
- `fields` binds an element to the content fields shown in focused element scope. Repeated DOM
  elements expose `data-item-key`; the v4 migration gives repeater items stable `_key` values.
- `visibility` names an optional boolean field. Hidden declared elements remain in the inspector's
  element list with a direct eye control so they can always be restored.
  `siteProps` limits which **site-wide** role styles reach it (a nav logo takes the heading
  colour and font, but not the heading size). `variant` is a button's natural look (filled,
  ghost…) so recolouring it keeps its character.
- `repeats: true` means one style applies to every item (every card, every nav link).
- The registry test (`src/blocks/registry.test.ts`) fails if a block renders a `data-slot` it
  doesn't declare, or declares one without a role.

### The cascade

```
Block's own CSS  →  Site style for the role  →  Section style for that element
                    (theme.styles[role],         (overrides.slots[name])
                     filtered by siteProps)
```

`elementStylesCss` turns the merged, sanitised values into CSS scoped to
`[data-section-id="…"] [data-slot="…"]`, marked `!important` so explicit choices beat legacy
inline styles. Nothing is emitted for an untouched element, so blocks keep their own design.
The inspector shows each value's source ("Site" or "Auto") with a reset.
Element colours open the existing colour picker directly, and element fonts use the full font
menu. Image filters are not offered; old stored filter keys are discarded by sanitisation.

This is not a separate component-wide role-style tier: section slot overrides apply directly
over site role styles and block CSS. Shared instances use their source's overrides, with no
local instance design tier. Repeated slots share appearance; `_key` selects item content but
does not create per-item styling. There is no generic container/layout role or arbitrary
capability composition; the eight declared roles are the current capability system.

### Background and layout

- `overrides.background`: custom colour (the palette switches to light or dark text by
  luminance), image with focal point, overlay strength and colour, blur (px slider), and a
  gradient preset with angle. See `src/core/theme/background.ts`. Blocks paint
  `var(--section-bg)`, which the renderer makes transparent when image or gradient layers exist.
- `overrides.layout`: content width and space above / below, falling back to
  `theme.layout.width` / `theme.layout.spacing`. Width reaches blocks as `--content-max`; blocks
  wrap their content in the shared `layout.inner` class so the cap actually applies.
  Site/section width is currently 560–1920px (default 1200px); spacing is 0–240px. Named
  Text/Narrow/Standard/Wide/Full widths and breakpoint-specific overrides are not implemented.
- `design.root`: `{ background?, spacing?, width? }`. Set `spacing: false` for blocks that manage
  their own padding (navs, footers) and `width: false` for full-bleed blocks.

Root flags control Inspector exposure; renderer suppresses generated spacing and section width
for their respective false flags. Background overrides are still sanitised/rendered regardless
of `root.background`, and command sanitisation does not receive the complete root capability
definition. See the stabilisation work in [ROADMAP.md](ROADMAP.md).

### Site settings

Kit, colours per light/dark mode (background, headings, subheadings, body text, accent), fonts,
layout (width, spacing), then one collapsible group per role, with eyebrow visibility last.
Semantic CSS variables and palette references exist; the older selectable surface/token-set
model does not. There is no per-section colour-mode control: a section changes its colours
through its background and elements. Contrast from arbitrary images still needs review.

### Inspector rule

Only show what applies. The element list is driven by declared slots; rendered state adds hover
and measurement data, while hidden optional slots remain available for restoration.
A hero without a subheading or cards never shows those groups.

### Adding a property

Add it to `ELEMENT_PROPS`, list it on the roles that use it in `ELEMENT_ROLES` (with bounds and
a fallback), then verify inspector, renderer, AI support and both export targets. Existing
record-shaped storage can accommodate some new properties without a schema bump; any changed
stored shape or meaning still requires an explicit compatibility/migration decision.

## Current editor details

- One click selects a block and its element together. Element scope separates relevant content and appearance between Content and Design tabs; Escape returns to block scope. Component and element names share one heading row; Visibility groups sit last on Design.
- Font menus show actual active site font names; colours open the direct colour picker.
- Optional elements have eye controls and a restoration path.
- Legacy nav/footer logos use the text slot's font-size control: BrandLogo images are `3em`
  wide. This is not a dedicated image-width primitive. Removal is the compact Remove action
  beside the label, matching backgrounds. Production logo sizing is queued in ROADMAP.
- Corners start linked; unequal existing values remain independent.
- Image tint is bounded to 0–90% in 1% increments with a colour picker. The pseudo-element tint requires an image wrapper; verify the slot markup before relying on it in new blocks.
- Block outlines use one 2px outside border. Camera movement clears hover until a fresh pointer hit test.

Earlier proposals are preserved in [archive/DESIGN_HISTORY.md](archive/DESIGN_HISTORY.md). The implemented editor appearance contract is [EDITOR_DESIGN.md](EDITOR_DESIGN.md); website styling remains governed by this document.

### Direct canvas editing

Double-clicking a declared element opens an editor form only when its `fields` binding is
unambiguous: one text/textarea field or one link label. Repeater bindings require the selected
stable item key. The Inspector remains available for every supported field; legacy slots with
no bindings and rich-text formatting still use it. Save commits one ordinary content command;
Escape cancels. Link label edits preserve the destination and shared edits reach their source.
Layer expansion uses the same declared slot labels, including optional elements that can be
restored through the Inspector. No extra website data is stored for this presentation.

## Shared brand guide

Styles opens a left panel of Themes, Brand and Colour schemes, keeping Canvas and the right
Inspector available. Clicking a card opens the full-screen Style guide with brand controls
and a live typography/palette preview; Done/Back/Escape returns to the triggering card.
Layout, element roles and Visibility remain in the right Inspector, including its unselected
site-wide fallback. Existing base palettes and role styling survive migration.
Schema v6 stores up to three named theme alternatives with light/dark palettes and heading/body
fonts. Switching themes preserves edits and leaves component styles, layout and section schemes
unchanged. The v5 migration snapshots the authored active theme and retains brand assets.
Up to three alternative schemes have independent light/dark palettes, referenced by section
overrides; unassign used schemes before removal. Shared light/dark logos fill empty logoImage
fields; explicit block logos win. Choose up to three families and assign semantic roles. Safe
legacy/custom names remain usable; only actual referenced fonts are collected for Canvas,
Preview and exports. The full cached catalog uses server-side GOOGLE_FONTS_API_KEY. Included
fonts work without it; exported sites never need the key. Root capabilities are enforced in
commands and rendering.
