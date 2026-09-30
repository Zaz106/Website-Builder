# Design contract

Current implemented guidance. Read before changing inspector Design controls or section overrides. Source takes precedence if this summary drifts.

## Current system (schema v4)

Everything is independent yet unbreakable: when a section is selected, every element it
renders (headings, body text, pills, links, buttons, cards, images) and its background and
layout can be styled on its own, but only through bounded controls a registry declares.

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

### Background and layout

- `overrides.background`: custom colour (the palette switches to light or dark text by
  luminance), image with focal point, overlay strength and colour, blur (px slider), and a
  gradient preset with angle. See `src/core/theme/background.ts`. Blocks paint
  `var(--section-bg)`, which the renderer makes transparent when image or gradient layers exist.
- `overrides.layout`: content width and space above / below, falling back to
  `theme.layout.width` / `theme.layout.spacing`. Width reaches blocks as `--content-max`; blocks
  wrap their content in the shared `layout.inner` class so the cap actually applies.
- `design.root`: `{ background?, spacing?, width? }`. Set `spacing: false` for blocks that manage
  their own padding (navs, footers) and `width: false` for full-bleed blocks.

### Site settings

Kit, colours per light/dark mode (background, headings, subheadings, body text, accent), fonts,
layout (width, spacing), then one collapsible group per role, with eyebrow visibility at the bottom. No surfaces, no
tokens, no per-section colour mode: a section changes its colours through its background and
its elements.

### Inspector rule

Only show what applies. The element list is driven by declared slots; rendered state adds hover
and measurement data, while hidden optional slots remain available for restoration.
A hero without a subheading or cards never shows those groups.

### Adding a property

Add it to `ELEMENT_PROPS`, list it on the roles that use it in `ELEMENT_ROLES` (with bounds and
a fallback), and the inspector, renderer, AI prompt and export pick it up. Only a new top-level
override key needs a schema change and a migration.

## Current editor details

- One click selects a block and its element together. Element scope separates relevant content and appearance between Content and Design tabs; Escape returns to block scope. Component and element names share one heading row; Visibility groups sit last on Design.
- Font menus show actual active site font names; colours open the direct colour picker.
- Optional elements have eye controls and a restoration path.
- Nav/footer logo images use the logo size control. Image removal is the compact Remove action beside the field label, matching backgrounds.
- Corners start linked; unequal existing values remain independent.
- Image tint is bounded to 0–90% in 1% increments with a colour picker. The pseudo-element tint requires an image wrapper; verify the slot markup before relying on it in new blocks.
- Block outlines use one 2px outside border. Camera movement clears hover until a fresh pointer hit test.

Earlier proposals are preserved in [archive/DESIGN_HISTORY.md](archive/DESIGN_HISTORY.md). The implemented editor appearance contract is [EDITOR_DESIGN.md](EDITOR_DESIGN.md); website styling remains governed by this document.
