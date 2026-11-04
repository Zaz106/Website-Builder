# Export contract

## IMPLEMENTED

`src/export/buildExport.ts` creates a file map; `/api/export` loads/migrates the submitted
document and returns a ZIP. Targets are Next.js App Router and React + Vite.

Portable source is copied verbatim: `core/theme`, `core/blocks`, renderer, block shared helpers,
project types/shared resolver and used block folders. Test files are excluded. The generated
registry imports used variants only. App templates, configuration, packages and resolved
`project.json` are generated. Dependency versions live in `export/versions.ts`.

Hidden sections are removed. Shared sources are resolved and inlined per page, then `shared`
is emptied. Defaults and asset/page references are resolved into output content. Block source
is copied once per variant, but shared content is duplicated in JSON. Unknown visible variants fail with page/section diagnostics instead of silently producing
partial pages. Hide or replace the missing block before exporting.

Referenced uploads are validated and written under `public/assets/`. Raster uploads were
re-encoded at ingestion; sanitised SVG remains SVG. Remote images remain remote URLs; this
is not universal image optimisation or offline packaging. Used local Satoshi files/license
are copied; actual used Google families/weight metadata generate font links without a catalog
API key. Referenced download files ship bytes with safe names; YouTube records resolve to their
canonical links. Brand asset logos ship with the same reference accounting.

The same renderer applies layout, backgrounds and slot styles in both targets. Authors mark
hook/event-driven blocks `runtime: "interactive"` and add `"use client"` themselves. The
exporter does not insert directives; registry tests check declarations against source.
Next keeps static blocks outside client boundaries. Vite is a client-rendered SPA, so a static
block declaration is not a zero-JavaScript guarantee for that target.

## Metadata and navigation today

Page metadata has title and description only. Next emits route metadata and generates known
slug routes. Vite initially emits the home title and updates title/description in the browser.
Both templates use `lang="en"`. Site identity, locale, canonical/social fields, robots controls
and structured data are not yet a project-document system.

Vite includes a Vercel SPA rewrite; other hosts require equivalent configuration. Unknown paths
fall back to home. It has no per-route prerendered HTML. Cross-page/hash/direct/history and native new-tab behavior are covered by export runtime
regressions; see [FLOW.md](FLOW.md).

There is no user-facing export preflight. Missing pages can become `#`, missing sections can
fall back to their page, while unknown visible blocks and missing referenced assets stop export with diagnostics. A successful ZIP/build is not
proof of complete output or working navigation.

## Verification and future requirements

`buildExport.test.ts` checks file structure, assets, references, inlining, portable imports
and versions. `npm run test:exports` writes a two-page fixture with an interactive FAQ, installs and builds
both targets, then runs browser checks for page/hash navigation, direct loads, history, new-tab
links and accordion behavior. CI runs it alongside unit/browser tests and the app build.

Production blocks must be checked at 390/768/1280/1920px with long content, semantic HTML,
keyboard/focus, ARIA, image layout stability and relevant states across Canvas, Preview and
both outputs. Builds alone do not verify visual parity or accessibility. Comprehensive axe,
visual-regression and Lighthouse budget gates are not implemented.

**DECIDED BUT NOT IMPLEMENTED:** metadata belongs in the document; preflight should report
errors and non-blocking quality warnings; Vite production SEO needs crawlable per-route HTML.
Maintain a measured baseline without promising Lighthouse 100 for arbitrary content.
Implementation work is queued only in [ROADMAP.md](ROADMAP.md).

## Portability direction

**IMPLEMENTED:** Next.js and React + Vite file downloads remain available; no hosting account
is required by this builder. Export is still named Export because publishing is not connected.

**EXPLORATORY:** editable Figma and Webflow output would need target-specific mappings from the
project/block contract. A [Figma plugin](https://developers.figma.com/docs/plugins/) can create
native nodes, but cannot automatically preserve every React behaviour or font. A
[Webflow Designer extension](https://developers.webflow.com/designer/reference/introduction)
can create native elements, styles and components; downloading JSX is not that integration.
Neither adapter is implemented or promised to round-trip. Start with a narrow supported block
subset and document fidelity/runtime limits before adding either to the export UI. Tailwind
alone does not make these targets work. Future implementation is queued in ROADMAP.
