# Blocks: adding, swapping and replacing

A **block** is one section design (a hero, a pricing table, a footer). Each block variant lives in
its own folder and describes itself: the editor inspector, the library, AI content, validation and
export are all generated from its definition. You never edit editor code to add a block.

```
src/blocks/<type>/<variant>/
  index.ts              ← definition: fields, label, category, component
  <Name>.tsx            ← pure React component
  <Name>.module.css     ← styles (container queries + CSS variables only)
```

Reference implementations to copy:

- `src/blocks/hero/hero-media` — text, links, image, select-driven layout.
- `src/blocks/features/features-cards` — repeater (a list of cards of any length).

The original 37 designs have `status: "legacy"`. They remain registered, visible in discovery and
available to saved projects while replacement blocks are selected or authored deliberately.
Replace compatibility variants only with an explicit content migration. `faq-b` and `faq-c`
demonstrate states; `cta-bold` is interactive because of its form.

## Design capabilities, states and runtime

Optional keys on `defineBlock` (types in `src/core/blocks/types.ts`):

```ts
design: {
  root: { background: true, spacing: true, width: true },   // section controls, default all on
  slots: {
    eyebrow:   { label: "Eyebrow", role: "pill", fields: ["eyebrow"], visibility: "showEyebrow" },
    heading:   { label: "Heading", role: "heading", fields: ["heading"] },
    body:      { label: "Text", role: "body" },
    primary:   { label: "Primary button", role: "button", variant: "filled" },
    secondary: { label: "Secondary button", role: "button", variant: "ghost" },
    media:     { label: "Image", role: "image" },
    card:      { label: "Card", role: "card", repeats: true },
    cardTitle: { label: "Card title", role: "subheading", repeats: true },
  },
},
states: { open: { label: "Open question", options: [{ value: "none", label: "None" }, …] } },
behaviours: [{ trigger: "question", event: "click", effect: "Opens and closes its answer", state: "open" }],
runtime: "interactive",
```

- **Elements (slots):** every piece a user would style gets `data-slot="<name>"` and an entry
  with a **role**: `heading`, `subheading`, `body`, `pill`, `link`, `button`, `card` or `image`
  (for images, put it on the wrapper whose direct child is the `<img>`, or on the `<img>`
  itself). Site styles for the role and the section's own styles are applied with scoped CSS,
  so the block needs no code for them. Bind focused content with `fields`; use `visibility` only
  for a declared optional boolean. Repeated pieces (cards, nav links) are one slot with
  `repeats: true`, and each rendered item carries its stable `_key` as `data-item-key`. Use
  `controls` to hide props that make no sense for the piece, and
  `siteProps` when a site-wide style would break it (a nav logo is a `heading` but must not
  take the site heading size; circular avatars shouldn't take the site image radius). Give
  buttons their natural `variant` (`filled`, `outlined`, `ghost`, `link`). `registry.test.ts`
  fails if a rendered `data-slot` isn't declared with a role. See `DESIGN.md`.
- **Content width:** wrap the content in `layout.inner` from `@/blocks/_shared/layout.module.css`
  (or cap it with `max-width: var(--content-max)`), otherwise the Width control does nothing.
- **Spacing:** the renderer pads the block's outer element with the section's space above and
  below. Set `root: { spacing: false }` for blocks that own their padding (navs, footers).
- **States:** the component receives `state` (e.g. `{ open: "2" }`) when the editor forces one;
  it's `undefined` on live sites, where the block uses its own React state. Forced state wins.
- **Behaviours** are listed read-only in the Flow view.
- **Runtime:** a block that uses hooks or event handlers must set `runtime: "interactive"` and
  start with `"use client"`; every other block must do neither, so it exports as static HTML.
  `registry.test.ts` enforces both.
- Never choose a background from `theme.mode`: paint `var(--section-bg)` (it becomes
  transparent when the user adds a background image) and cards with `var(--color-surface)`.
- Model optional buttons as an actions repeater (`min: 0`), not `showCta` booleans.
- Navigation and footer blocks may expose `logoImage: field.image(...)` alongside their text
  fallback. Render it through `_shared/BrandLogo`; the normal image field ingestion validates,
  re-encodes and stores uploads before the block receives an asset URL.

## Add a new block

1. **Create the folder** `src/blocks/<type>/<variant>/`. The `variant` id must be globally unique
   and match the folder name (e.g. `pricing/pricing-tiers`). Use an existing `type` (`nav`, `hero`,
   `features`, `testimonials`, `gallery`, `pricing`, `faq`, `cta`, `footer`, `stats`, `logos`) if
   it's interchangeable with those blocks — users can then switch between them from the Design tab (Block → Change) and matching content carries over.

2. **Define the fields** in `index.ts`:

   ```ts
   import { defineBlock, field, type InferContent } from "@/core/blocks";
   import PricingTiers from "./PricingTiers";

   const fields = {
     heading: field.textarea("Heading", "Simple pricing"),
     cta: field.link("Button", { label: "Start free", href: "/signup" }),
     plans: field.repeater(
       "Plans",
       {
         name: field.text("Name", "Pro"),
         price: field.text("Price", "$29"),
         features: field.list("Features", ["Unlimited pages"]),
         highlighted: field.boolean("Highlight", false),
       },
       [{ name: "Pro", price: "$29", features: ["Unlimited pages"], highlighted: true }],
       { min: 1, max: 4, itemTitle: "name" },
     ),
   };

   export type PricingTiersContent = InferContent<typeof fields>;

   export default defineBlock({
     type: "pricing",
     variant: "pricing-tiers",
     version: 1,
     label: "Tiers",
     category: "Pricing",
     status: "stable",
     fields,
     component: PricingTiers,
   });
   ```

   Field kinds: `text`, `textarea`, `richText`, `list`, `link`, `image`, `boolean`, `number`,
   `select`, `color`, `repeater` (and `commaList`, legacy only). Every field needs a sensible default — the
   block must look finished when first dropped on a page. Pass `{ ai: false }` to stop AI writing a
   text field (e.g. prices or legal text).

3. **Write the component** — a pure function of its props:

   ```tsx
   import type { BlockComponentProps } from "@/core/blocks";
   import ui from "@/blocks/_shared/ui.module.css";
   import styles from "./PricingTiers.module.css";
   import type { PricingTiersContent } from "./index";

   export default function PricingTiers({
     id,
     content,
     theme,
   }: BlockComponentProps<PricingTiersContent>) {
     return (
       <section className={ui.section} aria-labelledby={`${id}-heading`}>
         <div className={ui.container}>
           <h2 id={`${id}-heading`} className={ui.heading}>
             {content.heading}
           </h2>
           {/* ... */}
         </div>
       </section>
     );
   }
   ```

4. **Register it** — add one import and one entry in `src/blocks/registry.ts`.

5. **Run `npm run check`.** `registry.test.ts` renders the new block with defaults, with empty props
   and in dark mode, and checks the definition. Then look at it in the editor at all four
   viewports.

## Porting a component from another project

Most of the work is mapping its props to fields and its styles to tokens:

| In the source component                   | In a block                                                 |
| ----------------------------------------- | ---------------------------------------------------------- |
| Hard-coded strings / props                | Fields with defaults (`field.text`, `field.repeater`, ...) |
| Arrays of items                           | `field.repeater` (never numbered `item1Title` fields)      |
| Brand colours (`#111`, Tailwind `text-*`) | `var(--color-primary)`, `--color-accent`, etc.             |
| Fonts                                     | `var(--font-heading)`, `var(--font-body)`                  |
| `@media (max-width: …)` / Tailwind `md:`  | `@container site (max-width: …)`                           |
| `100vh`                                   | `var(--preview-vh, 100vh)` (the canvas frame's height)     |
| `next/image`, `next/link`                 | `<img>` / `<a>` (blocks also export to Vite)               |
| Global state, context, data fetching      | Remove — blocks only get `{ id, content, theme }`          |
| Animation libraries                       | Plain CSS; if unavoidable, add to `src/export/versions.ts` |

Tailwind classes won't work as-is (the project doesn't use Tailwind); convert them to a CSS module.

## Replacing a legacy block

- **Same variant id** (keeps existing pages working): rewrite the component and fields in place,
  bump `version`, and add `migrate(props, fromVersion)` to map old props onto the new fields. Set
  `status: "stable"`.
- **New variant id** (cleaner): add the new block, then remove the legacy one from the registry.
  Saved projects that still use the old variant show a "Missing block" placeholder, so only do
  this once no saved projects depend on it — or keep the legacy one until then.

## Available tokens

Set on every section wrapper, so section overrides (Design tab) apply automatically:

- Colours: `--color-primary` (headings), `--color-secondary` (subheadings), `--color-paragraph`,
  `--color-accent`, `--color-on-accent`, `--color-bg`, `--color-surface` (cards, derived from
  the background), `--color-border`, `--color-muted`, `--section-bg` (paint the section with this)
- Type: `--font-heading`, `--font-body`
- Shape: `--radius-control` (buttons, inputs), `--radius-card`
- Buttons: `--button-bg`, `--button-fg`, `--button-border`
- Layout: `--content-max`, `--page-gutter`, `--section-space`, `--stack-gap`

Per-element styling (sizes, weights, button padding, card shadows…) doesn't need variables: it
comes from the element's role and is applied to its `data-slot`.

`src/blocks/_shared/ui.module.css` has ready-made `.section`, `.container`, `.eyebrow`, `.heading`,
`.lead`, `.actions`, `.button`, `.primary`, `.secondary`. The `theme` prop is there for logic that
CSS can't express (e.g. `theme.showBadge`, `theme.mode`); prefer CSS variables for styling.

## Quality checklist

- [ ] Imports only `react`, `@/core/*`, `@/blocks/_shared/*` and its own files. No `next/*`,
      `@/editor/*`, `zod`, `zustand` or `immer` (the export test fails otherwise).
- [ ] No hard-coded colours or fonts; looks right in light and dark mode and with every style kit.
- [ ] Responsive via container queries; checked at 390, 768, 1280 and 1920 px.
- [ ] Every heading, text, pill, link, button, card and image is a `data-slot` declared with a
      role; content sits in `layout.inner`; hidden states are declared in `states` and honour
      the `state` prop.
- [ ] Every field has a realistic default; renders sensibly with empty strings and empty lists.
- [ ] Lists use `field.repeater` / `field.list` with `min`/`max`.
- [ ] Semantic HTML: one `<section>` root, heading levels (`h1` only in heroes), `aria-labelledby`,
      `alt` text from image fields, real `<a href>` for links.
- [ ] No `position: fixed` / `100vw` (breaks the canvas frame); use the container instead.
- [ ] Images have explicit aspect ratios so the layout doesn't shift.
- [ ] Image fields default to `{ src: "", alt: "" }` and render a styled placeholder when `src`
      is empty. As a CSS background, use `cssUrl(src)` from `@/blocks/_shared/media`, never string
      concatenation.

## Images and links

Blocks receive image `src` and link `href` values **already resolved and sanitised** by
`resolveContent` (`src/core/blocks/define.ts`):

- Uploaded images are stored as `asset:<id>` references. The renderer resolves them to the
  stored data URL in the editor and to `/assets/<id>.<ext>` in exports. A block never sees the
  `asset:` prefix.
- Image `src` is only ever `""`, a site path (`/…`) or `http(s)`. `data:`/`blob:`/other schemes
  fall back to the field default.
- Link `href` with `javascript:`, `vbscript:`, `data:`, `file:` or `blob:` (including obfuscated
  forms) becomes `"#"`.
- Links to pages of the site are stored as `page:<pageId>` or `page:<pageId>#<sectionId>` and
  arrive as real paths (`/about`, `/about#team`, or `#team` on the same page). A link to a
  deleted page becomes `"#"`.

So blocks can put these values straight into `<img src>` / `<a href>`. Changing an existing text
"image URL" field to `field.image` needs a version bump and `migrate` (see
`migrateImageUrl` in `_shared/media.ts` and the `cta-split` blocks).
