# Section design: how visual control should work

This is the plan for the inspector’s **Design** tab — the part that will grow into a huge,
vital piece of the product. Nothing here invents a new source of truth: the project document,
commands, and `defineBlock()` stay as they are. What we add is _declared, bounded design_,
not a CSS editor.

Share this with the architecture review. Do not implement the later stages until that review
lands; the hooks below are already in the code so the review can be concrete.

> **Read "Current system (schema v4)" directly below first.** It is what the code does today and
> wins over everything after it. The rest of this file is the history of how we got there
> (tokens, surfaces, texture and colour mode per section were tried in v2 and removed).

## Current system (schema v4)

Everything is independent yet unbreakable: when a section is selected, every element it
renders (headings, body text, pills, links, buttons, cards, images) and its background and
layout can be styled on its own, but only through bounded controls a registry declares.

### Elements and roles

- A block marks each stylable piece with `data-slot="<name>"` and declares it in
  `design.slots` (`src/core/theme/slots.ts`, `SlotDef`):
  `{ label, role, repeats?, controls?, siteProps?, variant? }`.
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
eyebrow toggle, layout (width, spacing), then one collapsible group per role. No surfaces, no
tokens, no per-section colour mode: a section changes its colours through its background and
its elements.

### Inspector rule

Only show what applies. The element list is driven by declared slots; rendered state adds hover
and measurement data, while hidden optional slots remain available for restoration.
so a hero without a subheading or cards never shows those groups.

### Adding a property

Add it to `ELEMENT_PROPS`, list it on the roles that use it in `ELEMENT_ROLES` (with bounds and
a fallback), and the inspector, renderer, AI prompt and export pick it up. Only a new top-level
override key needs a schema change and a migration.

> The section "Design system v1: direction" below records the review's answers (named slots, a
> site → section → slot cascade, bounded numbers). The current system above supersedes it where
> they differ.

## What the user is actually doing

There are three different jobs, and they must not be jammed into one “colours” list:

1. **Swap the block** — this hero for a different hero. Same _type_, different _variant_.
   Content that still fits is kept. This is `section.setVariant`, opened from Design → Block
   (thumbnail + Change) or the canvas toolbar. Unique-per-page types (nav, footer) _replace_
   rather than stacking; they never error with “already have one”.
2. **Arrange this block** — image left/right/stacked, 2/3/4 columns, card vs list. These are
   **fields on the block** with `tab: "design"`. They live in `props` like content does, because
   they belong to that variant, not to every section on the site.
3. **Restyle this instance** — dark mode, a different accent, later spacing and type scale.
   These are **section overrides**: a small, named bag on the section that the renderer turns
   into CSS variables. They must stay bounded. Never arbitrary CSS, never a free font-size
   slider on every node.

Content (copy, links, images, lists) stays on the **Content** tab. Design is the default tab
because it is iterated; content is usually written once.

## Three layers (do not collapse them)

```
Site theme            Section overrides         Block design fields
(theme on the         (section.overrides)       (props of fields with
 document)                                      tab: "design")
─────────────────     ────────────────────      ──────────────────────
palette, fonts,       mode, colour tokens,      layout, columns,
corners, buttons,     later: density,           alignment, image
eyebrow on/off        type scale, media size    position, “which bits
                                                show”
Applies to every      Applies to one section    Applies to one section
section unless        and *wins* over site      and only exists if the
overridden            theme                     block declared the field
```

The renderer already does: `theme` + `overrides` → CSS variables on the section wrapper →
the block styles against those variables. Block design fields are just props the component
reads (`content.layout`, `content.columns`). Keep that split.

## What a block must declare

Today a block declares `fields`. That is enough for content _and_ for per-block layout
(mark those fields `tab: "design"` — see `hero-media` / `features-cards`).

To make colour/type/image controls honest, each block should also declare **what it uses**:

```ts
defineBlock({
  // ...existing fields, component, placement
  design: {
    /** Theme colour tokens this block actually paints with. The Design tab only shows these. */
    tokens: ["primary", "paragraph", "accent"], // not "secondary" if there's no subheading
    /** Optional: which type styles exist, so we can offer size without a raw px input. */
    type: ["eyebrow", "heading", "body"],
    /** Optional: named media slots that may offer size/crop. */
    media: ["image"],
  },
});
```

Until `design.tokens` exists, the inspector shows the full palette (today’s behaviour) —
wrong for a footer with no subheading, which is why this belongs in the next schema bump,
not as a special case per block in the inspector.

## Bounded options, not numbers

> Loosened by "Design system v1: direction" → "Tokens, enums and bounded numbers": continuous
> properties (opacity, logo width, custom radius) may be clamped numbers.

Every visual control is a **named enum** (or a small integer range like columns 2–4). The
renderer maps names to CSS variables. That is what keeps export, AI, and future Angular in
sync: they all see `"headingScale": "lg"`, never `"fontSize": "37px"`.

Proposed override keys (add to `sectionOverridesSchema` when we implement, with a migration):

| Override       | Values                    | CSS variable                       |
| -------------- | ------------------------- | ---------------------------------- |
| `mode`         | site / light / dark       | already exists                     |
| `colors.*`     | `#rrggbb`                 | already exists                     |
| `density`      | compact / default / roomy | `--section-space`, `--stack-gap`   |
| `headingScale` | sm / md / lg / xl         | `--heading-size` (clamp per token) |
| `bodyScale`    | sm / md / lg              | `--body-size`                      |
| `mediaScale`   | sm / md / lg / full       | `--media-max` / aspect-ratio       |

Block fields (in `props`, `tab: "design"`) cover things that are _not_ universal:

- `layout`: imageRight / imageLeft / stacked
- `columns`: 2 / 3 / 4
- `align`: start / center / end
- `showEyebrow`: boolean (if the block has an eyebrow)

A block that has no image does not declare `media` and never sees a media-size control. A
block that has no subheading omits `"secondary"` from `tokens` and the colour row disappears.

## What the Design tab looks like (target)

1. **Block** — live thumbnail of the current variant; click opens the flyout of every variant
   of this _type_, previewed with this section’s content. This is how you change “the
   component”. Not a native `<select>` labelled Layout.
2. **Arrangement** — the block’s `tab: "design"` fields, as segmented controls when there are
   few options (image position, columns), otherwise the custom Select.
3. **Colour mode** — Site default / Light / Dark.
4. **Colours** — only `design.tokens`. Each row: swatch, token name, reset-to-site.
5. **Type** — only `design.type` roles, each a sm/md/lg/(xl) segmented control.
6. **Media** — only `design.media` slots, size enum + crop later.
7. **Density** — compact / default / roomy.
8. **Visibility / delete**

None of 5–7 ship until the schema review. 1–4 and the field `tab` already exist.

## What we will not do

- A general “font size” or “image width %” on every section. It explodes the export and
  fights the token system.
- Per-element selection on the canvas (click the heading, get a heading inspector). The
  unit of editing is the section. Type/media controls are _roles the block named_, not DOM
  nodes. (Revised by the v1 direction: selecting a **named slot** is fine, because a slot is a
  role the block declared, not an arbitrary node.)
- Override bags that accept any CSS. Named options only.
- Putting variant swap on the Content tab, or hiding it inside an unlabelled dropdown.

## Commands and AI

No new command kinds are required for block design fields: they are `section.updateProps`.
Overrides stay `section.setOverrides`. Variant swap stays `section.setVariant`. Adding a
nav when one exists is `section.add`, which the command layer treats as a swap so AI and
the library cannot produce a second header.

When type/density land, they are extra keys on the existing overrides object, versioned
through `migrate.ts`.

## Implementation order (after review)

> Superseded by "Design system v1: direction" below (implemented): section-level controls are
> tokens with a `section` scope and per-element control is slots.

1. `design.tokens` on `defineBlock`, inspector hides unused colour rows. Migration: missing
   `design` means “show all” so legacy blocks keep working.
2. `density` override + CSS variables on `SectionRenderer`.
3. `design.type` / `headingScale` / `bodyScale` as enums, variables consumed by
   `ui.module.css` (`.heading`, `.lead`, `.eyebrow`).
4. `design.media` / `mediaScale` for the image slot on blocks that have one.
5. Only then: per-block extras (letter-spacing, max-width of the text column) as _named_
   design fields, not a new override namespace.

The two reference blocks (`hero-media`, `features-cards`) should gain `design.tokens` first
and become the template; legacy blocks can opt in as they are replaced.

---

## Style scopes and full control (owner requirements, architecture open)

> **Status: answered by "Design system v1: direction" below, which is implemented.** Kept for
> the reasoning.
>
> Original status: requirements for the architecture review. Not implemented, not decided.
> The owner has set the goals below; the reviewing agent owns the architecture. The
> "Options" lists are starting points, not recommendations. Where this section conflicts
> with the smaller plan above, this section wins and the plan above should be revised.

### Requirements

1. **Styles are defined in their entirety at two scopes.** First _site settings_ (global),
   then _per component_. Every **user-relevant design decision** must be represented by the
   design system or deliberately fixed by the block author. Implementation constants
   (accessibility helpers, stacking, small alignment corrections, animation mechanics) don't
   need a control. The block exposes an intentional design surface, not every CSS
   declaration.
2. **Some components are constant across the site.** Headers, footers and CTAs should be
   one shared thing: edit it on any page and every page changes. Feature sections, heroes,
   etc. are per-page and differ from page to page.
3. **Control every detail, not only text and colour.** Backgrounds, spacing, sizes, type,
   alignment, borders, corners, buttons, media: all editable per component. It must still
   honour the project rules: every option is _named and bounded_ (enums, token scales,
   clamped ranges), mapped to CSS variables, and never arbitrary CSS.
4. **The background is independent of light/dark mode while still respecting it.** Picking
   a background must not be the same act as picking a mode, and a background must still
   look right, with readable text, when the site or section mode changes.

### Where the code is today (so the gap is concrete)

- **Site scope** is `SiteTheme` (`src/core/theme/types.ts`): palette (4 colours), mode,
  radius, button style, fonts, eyebrow toggle. There are no surface/background tokens, no
  spacing scale and no type scale.
- **Section scope** is `SectionOverrides`: only `mode` and `colors`. There is no background,
  spacing or type.
- **Block design fields** (`tab: "design"`) exist but only a few blocks use them.
- **No shared components.** `createPage` (`src/core/project/factory.ts`) gives each new page
  its _own copy_ of `nav-a` / `footer-classic`. Editing the nav on one page does not change
  another. `placement.maxPerPage` only stops a second nav _on the same page_.
- **Backgrounds are tied to mode inside blocks.** About 15 legacy blocks pick their own
  background from the mode (for example `theme === "dark" ? "#0a0a0a" : "#f9f8f6"` in
  `SplitCTA.tsx`, plus `_shared/styles.ts`). That is exactly the coupling requirement 4
  removes. Those blocks will need to read a variable such as `--section-bg` instead.

### A. Scope hierarchy

The resolution chain the owner describes, from broadest to narrowest:

```
Site settings  →  (type defaults?)  →  Shared component  →  Section instance  →  Block design fields
global tokens     "all heroes"         header/footer/CTA     this section only     variant-specific
```

Questions for the review:

- Is there a **per-type default** layer ("every Hero uses roomy spacing"), or is that just
  site settings plus presets?
- **Inheritance UX.** Every control should show whether its value is inherited or set, and
  offer "reset to inherited" (the colour rows already do this for the palette). Which scope
  a value came from must be cheap to compute for the inspector.
- **Where tokens live.** Proposed: all scopes use the same token vocabulary (for example
  `spacing: "roomy"`, `headingScale: "lg"`, `background: <surface ref>`), so a value can be
  promoted from section to site ("use this everywhere") without translation.

### B. Site-wide shared components

The owner's examples are header, footer and CTA. A CTA is interesting because a site may want
one shared CTA _and_ one-off CTAs, so "shared" is probably a property of the **instance**,
not only of the block type.

Options:

- **(a) Symbols / instances.** `project.shared: Record<id, SectionInstance>`; page sections
  hold `{ ref: sharedId }`. Editing either edits the shared source. "Detach" makes a local
  copy. This is closest to Figma components and covers the CTA case.
- **(b) Site layout slots.** `project.layout.header` / `project.layout.footer` render on every
  page outside `page.sections`, with a per-page "hide header" option. It is simpler, but it
  doesn't cover CTAs or custom placement.
- **(c) Scope declared on `defineBlock`** (`scope: "site" | "page"`). This is a per-type rule:
  simple for nav/footer, too rigid for CTAs.

Whatever is chosen must cover:

- **Commands.** New commands along the lines of `section.share` / `section.detach` /
  `shared.update`, and how `section.updateProps` on a referencing section routes to the
  shared source. One undo step per user action.
- **Overrides on a shared instance.** Can a page override a shared header (for example a
  transparent header on the home page only)? If so, which keys?
- **Renderer and export.** Resolve refs before rendering. The export should emit a shared
  component once (a real `Header.tsx` used by every page), not a copy per page.
- **Canvas and layers.** A visual marker for shared sections, and a warning when an edit
  will affect N pages. Dragging a shared section still follows the placement rules.
- **AI.** Commands target the shared id. "Rewrite the footer" must not create per-page forks.
- **Migration.** Existing projects have per-page copies. Proposed: collapse identical
  nav/footer instances into one shared source, and keep differing ones as detached copies.

### C. Full per-detail control, bounded

Candidate property groups per component. Each is a named option or a token scale; blocks
declare which ones they support, extending the `design: { tokens, type, media }` idea above:

| Group      | Examples (all named or clamped)                                       |
| ---------- | --------------------------------------------------------------------- |
| Background | surface token, custom colour pair, gradient preset, image + overlay   |
| Spacing    | section padding (top/bottom separately), stack gap, content width     |
| Typography | per role (eyebrow/heading/body/button): scale, weight, tracking, case |
| Layout     | alignment, columns, image position, order of slots the block names    |
| Shape      | corner radius, border/divider on/off and style, shadow level          |
| Buttons    | per button: variant (filled/outlined/ghost/link), size                |
| Media      | aspect ratio, fit (cover/contain), focal point, max size              |
| Visibility | show/hide optional slots (eyebrow, secondary button, image, logos)    |

Open questions:

- How far does "every detail" go before it becomes a CSS editor? The line in this doc is
  **roles the block named, never DOM nodes**. Does the owner's requirement move that line
  (for example per-card styling inside a repeater)?
- **Clamped numeric ranges versus enums** for spacing and size. A numeric range
  (`paddingTop: 0–160 in 8px steps`) gives more control; enums keep AI and export
  simpler. Tokens with a site-level scale that users can edit may give both.
- **Schema growth.** Every new key needs zod, a migration and export support. Should
  overrides become a versioned, registry-driven set of "style properties" (each property
  declares its schema, default, CSS variable and inspector control) instead of hand-added
  keys?

### D. Background independent of mode, respecting mode

Today "dark mode" implicitly means "dark background". The requirement separates them:

- **Mode** decides the _palette_ in use (text colours, borders, the default surface).
- **Background** is chosen separately, and must stay legible and on-brand in both modes.

Options (they can be combined):

- **(a) Surface tokens.** Site settings define a small set of surfaces _per mode_
  (`base`, `raised`, `muted`, `inverse`, `accent`). A section picks a surface _name_, and
  switching mode swaps its value automatically. This is the cleanest and most AI-friendly.
- **(b) Colour pairs.** A custom background is stored as `{ light, dark }`. The dark value is
  optional and derived (via lightness mapping) when missing.
- **(c) Image or gradient backgrounds** with an overlay whose tint and opacity follow the
  mode, so text contrast holds.

Whichever is chosen:

- **Text contrast** must be guaranteed. Either text tokens derive from the chosen background
  (`contrastText` already exists in `src/core/theme`), or the inspector warns below WCAG AA.
- **"Respecting mode" needs a definition.** Section mode `site` plus background `inverse`
  should give a dark band on a light site and a light band on a dark site, without the user
  touching anything when the site mode flips.
- **Legacy blocks** must drop their hard-coded mode backgrounds and read `--section-bg` (and
  friends) from the renderer. This is a block-by-block migration and a good candidate for
  the first step.

### E. Site settings panel (target shape)

The site panel grows from one list into grouped sections that mirror the scopes above:

- Colours
- Surfaces (per mode)
- Typography (fonts plus type scale)
- Spacing scale
- Shape (radius and borders)
- Buttons
- **Shared components**: header, footer and shared CTAs, each with a link that selects it on
  the canvas

The section Design tab then shows the same groups, filtered to what the block declared, with
inherited values visible and resettable.

### Constraints that still hold

- The document is the source of truth, changed only through commands. Schema changes need a
  migration in `migrate.ts`.
- Blocks stay pure: they read CSS variables and use container queries, and never import
  editor code.
- Overrides are named and bounded. AI produces commands or content, never styles or code.
- Export must produce the same result as the canvas from the same resolved tokens.

---

## Design system v1: direction

> **Status: implemented in v1 (schema v2)**, except the new header and hero: block porting was
> deferred, so slots are proven on `hero-media` and `features-cards` instead. Where the code
> lives:
>
> - Tokens: `src/core/theme/tokens.ts` (`TOKENS`, scopes `site` / `section`, enum or bounded
>   number controls, CSS variables per token). Site values in `theme.tokens`, section values in
>   `overrides.style`; the inspector shows "Inherited" or "Reset" for each.
> - Slots: `src/core/theme/slots.ts`. Blocks declare `design.slots` (`kind`: text, action, media,
>   box, grid; optional `controls`, `bounds`, `repeats`) and mark elements with `data-slot`.
>   Slot styles live in `overrides.slots` and render as CSS scoped to
>   `[data-section-id] [data-slot]`, generated only from validated values. Clicking inside a
>   selected section on the canvas selects the slot under the pointer.
> - Backgrounds: `src/core/theme/background.ts` and `BackgroundControls.tsx`.
> - Rich text: `src/core/blocks/richtext.ts` (`**bold**`, `*italic*`, `==accent==`, `~~muted~~`).
> - Kits: `src/core/theme/kits.ts` (Studio, Minimal, Editorial, Luxury, Technical, Bold,
>   Organic); the old presets and "Apple" are gone.
> - Shared components: `project.shared` (see `ARCHITECTURE.md` → "Shared components").
> - Interactions, links and component states: `ARCHITECTURE.md` → "Links, interactions and
>   states".

### The missing piece: named slots

Broad roles (`heading`, `body`, `media`) are not enough once blocks differ a lot: some have
pills, several image sizes, two kinds of link, unusual artistic pieces. A block instead
declares **slots**: the meaningful pieces a user may manipulate. The internals can be
completely different between blocks. The contract stays the same.

```
Header:   root, logo, navigation, navigationItem, primaryAction, secondaryAction,
          mobileMenuToggle, mobileMenu
Hero:     root, eyebrow, heading, body, primaryAction, secondaryAction, primaryMedia,
          secondaryMedia
Cards:    root, heading, body, grid, card, cardIcon, cardHeading, cardBody, cardAction
Artistic: root, portrait, floatingImage, wordmark, accentText, marquee
```

Each slot has a **kind** and declares which **controls** it supports. The inspector renders
only what is declared, so a hero without a second image never shows second-image controls, and
a strange custom block can expose three unusual slots and still be valid. No custom inspector
code per block.

```ts
defineBlock({
  // ...fields, component, placement
  design: {
    root: { background: true, spacing: true, contentWidth: true, border: true, effects: true },
    slots: {
      heading: {
        kind: "text",
        controls: ["color", "scale", "weight", "align", "tracking", "case"],
      },
      primaryAction: {
        kind: "action",
        controls: ["variant", "color", "size", "padding", "radius"],
      },
      primaryMedia: {
        kind: "media",
        controls: ["size", "aspectRatio", "fit", "focalPoint", "radius", "opacity"],
      },
    },
  },
});
```

This replaces the earlier `design: { tokens, type, media }` idea (tokens become the `color`
control on the slots that paint with them). Blocks without `design` keep today's behaviour
(full palette), so legacy blocks keep working.

In the component, a slot is just a stable hook the renderer can target with variables, for
example `data-slot="primaryAction"` plus per-slot variables such as `--slot-primaryAction-radius`.
The exact mechanism is decided when this is implemented. Slots inside a repeater (`card`) are
styled as one slot for every item, not per item.

### Two systems that must not be confused

**Style inheritance (a cascade, not class inheritance):**

```
Site tokens  →  Section overrides  →  Slot overrides
```

The site says "button radius 10, padding medium, style filled". The hero inherits all of it.
Its secondary action overrides only `variant: link` (an underlined link with no button) and
inherits everything else. Every control shows where its value comes from and can be reset:

```
Radius   10px   Inherited from Site   [Reset]
```

A per-type default layer ("every hero is roomy") is not needed for v1. Style kits and saved
presets cover it.

**Component configuration** (what the block _is_, not how it's styled): block variant, layout
fields (`tab: "design"`), content fields, visibility, repeaters and interaction settings.

### Tokens, enums and bounded numbers

Semantic controls when semantics exist, constrained numbers when the property is naturally
continuous, never arbitrary CSS.

| Property                     | Representation                    |
| ---------------------------- | --------------------------------- |
| Type scale, spacing          | token (site-level scale)          |
| Font weight                  | allowed weights of the font       |
| Layout, alignment, image fit | enum                              |
| Button variant               | enum (filled/outlined/ghost/link) |
| Columns                      | bounded integer                   |
| Opacity, overlay strength    | bounded number                    |
| Logo width                   | bounded number                    |
| Custom radius                | bounded number                    |
| Per-corner radius            | four bounded numbers              |
| Focal point                  | x/y, 0–100                        |
| Gradient angle               | bounded number                    |
| Number of cards/buttons      | the repeater's length             |

Each style property should be defined once in a registry (schema, default, bounds, CSS
variable, inspector control, which scopes allow it). Adding a property then means one registry
entry plus a migration, not hand-editing the inspector, renderer and exporter separately.

### What to borrow from Figma

Borrow Figma's interaction quality, not its graphics model. This tool edits responsive,
semantic web components, not arbitrary shapes.

- **Yes:** alignment, direction (horizontal/vertical), grid settings where declared, opacity,
  corner radius (including per-corner) on cards, buttons and images, fill/background, borders,
  shadow levels, image fit/crop/focal point, text alignment/size/weight/tracking/case.
- **Only on media slots:** flip horizontal/vertical (mirroring a whole header would mirror
  its text).
- **No:** freeform/absolute positioning. It is the fastest way to break the promise that sites
  stay responsive.
- **Effects are named, never raw values.** Shadow: none / soft / medium / strong.
  Texture: none / fine grain / film / paper. Blur: named levels. Never
  `filter: blur(7.4182px)`.

### Buttons and links

- A **global button style** at site level: variant, radius (slider), padding (size token with a
  bounded custom option), text case, weight. Sections and slots override individual properties.
- "No CTA / one CTA / two CTAs" is the **length of an actions repeater** (`min: 0, max: 2`), not
  `showCTA1` / `showCTA2` booleans.
- A CTA that looks like a link is `variant: link` on the action slot.
- Text case is an enum: none / uppercase / lowercase / capitalize. (Other casings, such as
  camelCase, change the content itself, so they would be a content transform, not a style.)
- Where a link goes is a structured target, not a URL string. See `ARCHITECTURE.md`.

### Bounded rich text (colouring one word)

Heading and body fields can support a small set of **semantic marks**: bold, italic, accent,
muted, link. "Build websites that _actually feel designed_" stores an `accent` mark on that
range, and the mark resolves to the current accent token, so themes, AI and export stay
reliable. Never store `<span style="color:#8732ff">` in content. A custom-colour mark can come
later if it's really needed. This needs a new field kind (for example `field.richText`) with a
constrained document format and a migration from plain strings.

### The header as the first test

Build a new header (and then a hero) against this system before anything else. The header
exercises almost everything:

- **Content:** logo image, nav-item repeater, actions repeater (0–2).
- **Design:** alignment and nav placement (left/centre/right), content width, logo size,
  surface/background, border, blur, sticky behaviour, menu breakpoint, mobile-menu style.
- **Slots:** logo, navigation, navigationItem, primaryAction, secondaryAction,
  mobileMenuToggle, mobileMenu.
- **Logo sizing:** width only, with the aspect ratio preserved, plus a max height and
  contain/cover fit. No independent width and height (it lets people distort the logo)
  unless a real need appears. Sizes respect every viewport.
- **Mobile menu:** needs the component-state preview (menu open) to be designable at all.

The hero then tests: image size, image as a full background (a layout option: media behind
content with an overlay), removing or restyling a CTA, accent marks in the heading.

### Backgrounds as a layer stack

This settles section D above: (a) surface tokens plus (c) image/gradient with overlay.

```
Background
  Surface:  base / raised / muted / inverse / accent / custom
  Image:    optional (fit, focal point)
  Gradient: optional (named preset or bounded stops + angle)
  Overlay:  optional (tint follows mode, bounded strength)
Effects
  Shadow / blur / texture (named levels)
```

Surfaces are defined per mode in site settings, so a section on `inverse` gives a dark band on
a light site and a light band on a dark site without the user doing anything. Gradients and
colours must be editable beyond "accent" (today only the accent colour can be changed).

### Content width is a site setting

The section background always spans the full viewport. The inner content is capped:

```
Section background ───────────────────────────────────────── full width
                  ┌───────────────────────────┐
                  │   inner content (max)     │
                  └───────────────────────────┘
```

A width scale with values that can be edited in site settings, which sections pick by name:

```
Text      720px
Narrow    960px
Standard 1280px
Wide     1440px
Full     no cap (still has the page gutter)
```

This extends the existing `--content-max` / `--page-gutter` tokens. A hero can be "Wide" while
the FAQ is "Narrow". On a 4K screen the background fills 3840 px, but paragraphs don't become
3000 px wide.

### Editor viewports are independent of the physical screen

The physical monitor (27" 1080p vs 32" 4K) only changes how much editor workspace there is. The
canvas still renders true CSS widths, and zoom stays a visual transform (already the case). A
larger screen should just show more of the page at 100%, not enlarge the site. Later, extend the
viewport picker to Mobile / Tablet / Laptop / Desktop / Wide / Custom, with zoom presets
(Fit / 50 / 75 / 100 / 125%).

### Style kits instead of presets

(Implemented in `src/core/theme/kits.ts`.) The old presets (Minimal, Apple, Elegant, Bold, Clean,
Tech) felt cheap because a preset could only change palette, mode, radius, button style and fonts.
There's nothing else to change yet. Once the tokens above exist, presets become **style kits**
that set:

| System     | Example                            |
| ---------- | ---------------------------------- |
| Palette    | brand and neutral palette          |
| Surfaces   | base, raised, muted, inverse       |
| Typography | families, scale, weights, tracking |
| Spacing    | tight to generous                  |
| Shape      | corners, borders                   |
| Buttons    | shape, weight, sizing, padding     |
| Width      | narrow / standard / broad          |
| Effects    | shadow language                    |
| Media      | default radii and aspect feel      |
| Motion     | later                              |

An "Editorial" kit should really feel editorial, "Luxury" restrained and spacious, "Technical"
tight and sharp. Rename or replace the "Apple" preset before commercialising, and build a
recognisable identity of our own rather than imitating another brand.

### Implementation order

1. Style-property registry and site tokens (surfaces per mode, type scale, spacing scale,
   width scale, global button style). Migration.
2. `design.root` / `design.slots` on `defineBlock`, slot overrides on the section, and
   inherited/reset UI in the Design tab.
3. New header, then new hero, as the proving blocks (plus component-state preview for the
   mobile menu).
4. Background layer stack; migrate legacy blocks off hard-coded mode backgrounds onto
   `--section-bg`.
5. Rich-text marks.
6. Style kits replacing presets.
7. Shared components (section B above) can run alongside steps 3–4, since header and footer
   are the first candidates.
