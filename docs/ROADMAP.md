# Roadmap

The architecture and focused-editing foundation are implemented. See [HANDOVER.md](HANDOVER.md) for current status and [archive/ROADMAP_HISTORY.md](archive/ROADMAP_HISTORY.md) for historical delivery.

## Next: flat editor redesign

The next implementation is the editor-only visual and interaction redesign in
[FLAT_EDITOR_PLAN.md](FLAT_EDITOR_PLAN.md). It starts from the now-settled selection hierarchy and
does not change rendered websites, project data or block capabilities. Do not fold new features
into that pass.

Responsive sizing, link editing and image sizing are tracked in
[OPEN_DESIGN_DECISIONS.md](OPEN_DESIGN_DECISIONS.md).

Interaction bindings, editable Flow wiring, more gradients and custom rich-text colours remain
parked until the flat redesign is complete and measured.

## After v1: publishing quality (parked, direction only)

Parked until the flat editor redesign is complete and reviewed.

### Site identity and metadata live in the project

Metadata belongs in the document, not in the exporter. Export only _checks_ it. Today
`PageDocument.seo` has `title` and `description`. Extend it (schema bump plus migration):

| Site-level                      | Page-level                       |
| ------------------------------- | -------------------------------- |
| Site name                       | SEO title                        |
| Production URL                  | Meta description                 |
| Favicon (and generated icons)   | Slug                             |
| Default OG image                | Canonical override               |
| Social handles                  | OG title / description overrides |
| Default locale                  | OG image override                |
| Organisation / business details | Index / no-index                 |
| Title template (`%s · Site`)    |                                  |

A Site settings → Identity/SEO panel edits these at any time. Favicon and OG image go through
the existing asset pipeline.

### Phased export with preflight

Export becomes steps: identity (favicon, OG image, site URL), then a preflight review, then
download. Preflight separates:

- **Errors** (the export would really be broken): links to deleted pages, unresolved link
  targets, invalid assets.
- **Warnings** (the export works but SEO, accessibility or social previews suffer): missing
  favicon or OG image, missing or duplicate titles and descriptions, missing alt text, oversized
  images, broken heading structure (none or several `h1`, skipped levels), missing site URL
  (canonicals and sitemap need it).

Warnings never block export. The builder shouldn't nag.

### What the export generates

`sitemap.xml`, `robots.txt`, canonical tags, Open Graph and Twitter card tags, favicons/icons,
and JSON-LD where it fits (Organisation / LocalBusiness from site details, FAQPage from FAQ
blocks, BreadcrumbList for nested pages).

- **Next export:** use the framework's metadata API per route (check the docs in
  `node_modules/next/dist/docs/` first, as this Next version differs from older ones).
- **Vite export: every route must get its own crawlable HTML document** (prerendered at build),
  with its metadata in the static HTML. A client-rendered SPA that only sets metadata after
  JavaScript runs doesn't meet the bar. This is a requirement on the Vite exporter.

### SEO and AEO

There's no official "AEO approved" standard. Treat it as making pages easy for search engines and
answer engines to understand: semantic HTML, a clear heading hierarchy, descriptive titles and
headings, meaningful internal links (structured link targets help), structured data, useful alt
text, accessible markup and clean crawlable HTML. The block checklist in `BLOCKS.md` already
covers most of the markup side.

### Lighthouse

We can't honestly promise every exported site scores 100. Users can upload huge images, add
analytics or embeds, load many fonts or host badly, and scores vary between runs. The promise
is:

> Every built-in block and a representative untouched export pass strict Lighthouse,
> accessibility and performance budgets, and the builder tells users when their own changes
> reduce that.

To enforce it: add automated axe accessibility tests per block, visual regression tests and
Lighthouse CI against a sample export in CI. Static blocks ship no JavaScript (see
`ARCHITECTURE.md` → "Static vs interactive blocks"). Images are already re-encoded to WebP at
≤ 2000 px. Add responsive `srcset` sizes and lazy loading below the fold.

## Later

- **Angular export** — a new target in `src/export/templates.ts` plus Angular implementations of
  each block keyed by the same variant ids.
- **Editor light theme** — the editor's colours are already `--editor-*` tokens in
  `src/editor/editor.css`; add a `[data-editor-theme="light"]` set and a toggle.
- **Server persistence and accounts** — implement `ProjectRepository` against a database; the rest
  of the editor is unaffected.
- **Iframe canvas** — render the canvas inside an iframe for complete style isolation, if a block
  ever needs real viewport media queries or global CSS.
- **Shared rate limiting** for `/api/ai-content` and `/api/ai-edit` (currently in-memory per
  server instance, `src/app/api/_lib/gemini.ts`).
