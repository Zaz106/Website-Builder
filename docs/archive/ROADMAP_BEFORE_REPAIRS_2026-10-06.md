**HISTORICAL SNAPSHOT.** Superseded by the 6 October delivery and current checkpoint. These instructions are context, not an active task.

# Roadmap

Pending work only. [CHECKPOINT.md](../CHECKPOINT.md) records the current verification through Header v1; implemented
contracts are indexed in [README.md](../README.md). Preserve the updated workspace direction.
The ordering below is a recommendation for the next feature-sized changes, not permission to
start them all at once.

**Verified 5 October 2026:** sections 1–6 remain open; the completed October 4 workspace
delivery is distinct from section 2. Dated audit/delivery evidence is preserved in the
[checkpoint archive](CHECKPOINT_2026-10-01_TO_05.md).

## 1. Stabilise the contracts needed by the first production blocks

**DECIDED BUT NOT IMPLEMENTED: enforce declared bounds in the core.**

- Unify field validation/normalisation for commands, load and rendering: number bounds,
  select membership, text/list/repeater limits, nested scalar shapes and repeat-item identity.
  Preserve legitimate partial typing and existing saved documents through explicit policy.
- Close the normal-dispatch schema gap, accounting for internal commands such as project.reset
  that the external schema does not currently include. Validate ID syntax/uniqueness for page/section creation,
  duplication and load. Keep failed batches atomic. Cover malformed commands as well as UI edits.
- Resolve reference-bearing defaults through the same asset/link resolvers as stored values.
- Make both variant replacement paths sanitise design overrides consistently; honour declared
  root capabilities rather than merely hiding their controls.
- Acceptance: invalid core inputs cannot defeat a block's declared constraints; historical
  migrations and shared edits/undo still work. Use existing document shapes unless the repair
  actually changes persisted meaning; add a migration when it does.

**DECIDED BUT NOT IMPLEMENTED: reliable link projection and navigation.**

- Keep LinkTarget plus the current `page:` encoding. Reconcile Flow with declared/resolved
  content, visible sources and visible destinations. Cover defaults, optional fields, shared
  instances, malformed/missing targets, hidden anchors, email/phone and legacy relative links.
- Start with a pure field-aware projection; add narrowly declared link-visibility metadata only
  where fields/slot visibility cannot express actual rendering. Do not add another graph store.
- Share destination checks with future preflight. Decide whether unavailable targets are errors
  or fallbacks; do not silently rewrite existing authored links.
- Test Preview and generated Next/Vite navigation: page/section targets, direct hash loads,
  back/forward, modified/new-tab clicks, renamed slugs and deleted/hidden destinations.
- Define copied-page self-link retargeting. Do not accidentally redirect intentional links to
  the original page.
- Extend generated-build/browser fixtures to at least two pages and an interactive block.
  Existing CI already runs both export builds; strengthen coverage rather than duplicating jobs.

## 2. Workspace revision before portfolio/Header

**DECIDED direction; NOT IMPLEMENTED:** follow [WORKSPACE_REVISION.md](../WORKSPACE_REVISION.md)
for the eight owner requests and the shared-brand decision. That brief specifies UI/data
boundaries; this roadmap is the authoritative work queue. Do not implement the whole revision
in one pass. Review the smallest coherent feature with the owner before proceeding.

Recommended order after the contract/link repairs above:

1. Shell and hierarchy: accessible chevron/submenus, remove standalone save status, split
   Insert from Library, square rail targets, collapsible panel, clearer Layers/group icons,
   and remove the right Inspector's global-style fallback. Preserve all current commands,
   views, viewport controls and accessible keyboard/text behavior.
2. Local project actions: flush/cancel save coordination before project switching/deletion;
   New/Open/Duplicate/Delete, useful Save/Saved, then bounded persistent Version History and
   validated selection clipboard as separate changes. Import remains deferred. Account,
   notifications and Help destinations only operate when the underlying service/URL is real.
3. Image Library foundation: retain valid unused uploads across reload, reference-aware asset
   removal, search/filter/filename/preview and upload actions. Correct misleading upload
   guidance. Derive remote/default used-media inventory rather than duplicating block state.
   Extend to generic files and named YouTube references with migration, storage limits,
   consumer capabilities and export tests; do not reuse image data URLs for arbitrary files.
4. Brand guide: shared light/dark logos, at most three named colour schemes and three selected
   font families, with semantic role assignment and existing bounded global styles retained.
   Settle legacy light/dark mapping, scheme references and font validation before migrating.
   Use a cached Google catalog with a configured server key; render/export without that key.
5. Dedicated settings workspace: implement existing General/page settings first; keep requested
   category navigation honest about unavailable services. Add metadata via commands/migration
   and matching exports. Full domain/form/CMS/account/hosting backends remain separate work.
6. Multipage Canvas: same PageRenderer per frame, page-aware geometry/selection, in-page reorder,
   stable camera and real viewport widths. Test shared editing/undo and realistic page counts.
   This depends on identity/link repairs and shell geometry, not the brand guide or service
   backends; it may move earlier if chosen as the next coherent feature. Cross-page dragging
   is deferred until its command/interaction behavior is decided.

Acceptance across this revision: website edits remain validated/undoable; transient menus,
panels, frame offsets and account UI never become a second persisted website model. Preserve
existing project data during migrations, Canvas/Preview/export parity and generated-site
responsive rules. Add targeted regression/browser checks for each implemented slice.

## 3. Portfolio reference blocks before general Header v1

**DECIDED ordering; final visual specification pending:** follow the separate “Plan portfolio
site and blocks” brief for Blain van Rooyen before the general-purpose Header reference.
Inspect the actual supplied designs/assets and approve the first small block before porting.
That chat proposed warm editorial styling, oversized type, a project-led Home/Work/About and
case-study structure. These are planning inputs, not an approved design or implemented theme.
Use a single static accent; do not build daily/changing accent colours.

Start with the dependencies actually needed by its approved navigation, name-led hero,
featured work/project grid and case-study content. Then split bio, metadata, media sequences,
next-project navigation and contact footer as justified by the pages. Reuse the existing
fields, typed links, shared sources and semantic slots. Record missing bounded capabilities
before adding them; avoid a bespoke portfolio engine. External source needs provenance and
redistribution permission before becoming a native reusable block.

General Header/Hero milestones below follow this reference work. Reuse accepted portfolio
primitives where useful; do not force the portfolio to wait for a universal nav abstraction.

## 4. Production Header v1

**DECIDED BUT NOT IMPLEMENTED:** build a new reference-quality nav variant using current
fields, commands, assets, shared sections, slots and renderer.

- Navigation items: bounded repeater containing real link fields and stable item keys.
- Logo: image/text fallback, real home link, bounded sizing preserving aspect ratio.
- Actions: zero/one/two real CTAs with independent primary/secondary styling and inheritance.
- Named slots only where meaningful: logo, navigation items, primary/secondary action, toggle
  and panel. Reuse existing roles with narrowed controls; don't expose arbitrary DOM styling.
- Semantic navigation/buttons, keyboard focus, long labels, image alt text and safe new tabs.
- Retain legacy nav IDs for saved projects; a same-ID replacement instead needs a block migration.
  Do not change the default starter to the new variant until it passes its acceptance checks.
- Shared editing/detach use existing commands; verify coherent undo on all affected pages.

**Recommended smallest choice (EXPLORATORY until implementation):** use two named optional
link fields for independently styled CTAs; this fits current slot/visibility semantics.
Use a repeater for truly repeated nav items. A two-item action repeater is possible, but the
current repeated-slot style applies to every item; independent CTA appearance would need a
deliberate role/slot mapping. Do not build general per-item styling just to ship a header.

No new project-wide link/shared-state schema is intrinsically required for this header.
New fields/definition versioning and any bounded logo property must still be reviewed for
compatibility. A full responsive override system is not a prerequisite.

## 5. Wire Header into Flow

- Ensure the new logo/nav/CTA fields appear automatically in the corrected derived projection.
- Verify shared header links contribute on every visible instance; Inspector edits and undo
  update Flow without an extra write.
- Keep Flow read-only for this milestone. Editable ports, modals and automation are separate.
- Acceptance: displayed links match actual visible Header links and broken-target diagnostics.

## 6. Responsive menu and hidden states

- Complete Header v1 before calling it production-ready: container-driven collapse, real burger
  button, accessible expanded/controls state, escape/focus behaviour, hidden-panel focus safety
  and sensible close-on-navigation behaviour.
- Reuse existing block `states`, `behaviours`, editor previewStates and Interact mode.
- Verify forced-open design previews and normal intrinsic state in Canvas/Preview/Next/Vite at
  390, 768, 1280 and 1920px, plus long content and enlarged text. Zoom must not change layout.
- Keep motion modest and respect reduced motion. No general overlay engine is needed.

## 7. Production Hero v1, then the page library

Use Header lessons without forcing identical internal markup. Hero should demonstrate typography,
bounded content widths, image crop/focal point, optional actions, inherited styles, image layout
stability and real links. The existing hero-media is a contract example, not a production-quality
certification.

Then work through logos/social proof, features/services, content, galleries/media, testimonials,
pricing, FAQ, CTA and footer. Adjust order when a concrete dependency justifies it. Every block
must pass its content, responsive, accessibility and export checks before expanding the catalog.

## Cross-cutting decisions, when a component needs them

**EXPLORATORY: responsive values.** Evaluate a 4px spacing scale, rem output, container-fluid
clamps and an optional mobile override against real Header/Hero cases. Current bounded pixels
are not a universal responsive guarantee. Separate button height/padding and avoid four arbitrary
breakpoint values by default. Test long labels and 200% text before adopting a model.

**DECIDED direction, representation pending:** semantic content widths (Text/Narrow/Standard/
Wide/Full) backed by bounded site values. Current implementation has one site width and a section
override. A new stored model requires migration; don't expose free CSS.

**EXPLORATORY: media sizing.** Named sizes or a bounded max-width must respect grid/container
allocation. Logo sizing is a specific case; avoid generic absolute width/height controls.

**EXPLORATORY: link UI simplification.** Default to a page, with optional section and clear
external/email/phone choices. Preserve the typed model and current UI direction.

**EXPLORATORY: small file splits.** Extract cohesive validation/CSS helpers from slots.ts,
AI context/prompt/parsing from edit.ts, or link/repeater controls from FieldControl when touching
those responsibilities. Do not launch a broad restructuring project.

## Publishing quality

**DECIDED BUT NOT IMPLEMENTED:**

- Project metadata: site name, production URL, locale, title template, favicon/default OG image
  and suitable organisation data; page canonical, social overrides, index/no-index and relevant
  structured data. Add schema migrations and normal editing commands.
- Preflight errors for broken destinations/unavailable blocks or assets; non-blocking warnings
  for missing descriptions/alt/social images, duplicate titles and oversized assets. Reuse the
  same reference checks as Flow. Avoid turning warnings into a nagging workflow.
- Stop silently omitting unknown blocks during export; report actionable diagnostics before
  download and preserve compatibility paths for historical documents.
- Generate canonical/social metadata, icons, sitemap/robots and suitable structured data.
  Vite must gain crawlable per-route HTML before production SEO claims.
- Introduce targeted axe/keyboard and visual-parity coverage for reference blocks and measured
  performance budgets for representative exports. Add image srcset/lazy-loading policies where
  appropriate. Never promise Lighthouse 100 regardless of user content.

## Later; no dependency for Header v1

- **DECIDED direction:** preserve conceptual shared sources in export without duplicating source
  content; adapt per-page link resolution and test both targets. Current inlining remains valid
  rendering behaviour. Nested reusable compositions and choosing among multiple shared sources
  need a product requirement first.
- **EXPLORATORY:** user-configurable overlay/form interactions and editable Flow. Resolve the
  reserved legacy binding shape, declare capabilities, then add commands/migrations and runtime.
- **EXPLORATORY:** reviewed external component intake (including sources such as 21st.dev):
  dependency analysis, field/asset/link adaptation, slots, responsive/export/a11y checks and
  licensing/provenance before commercial redistribution. No runtime service dependency.
- **EXPLORATORY:** extra gradient presets and bounded rich-text colours.
- **EXPLORATORY:** server persistence/accounts behind ProjectRepository; shared AI rate limiting.
- **EXPLORATORY:** iframe isolation only if actual requirements exceed container isolation;
  Angular export only with a deliberate portable-rendering strategy.

## Workspace follow-ups

- **DECIDED deferred:** project import with format/version validation, migration, fresh/conflicting
  identity policy, asset limits and a reviewable result. Keep it separate from New Project.
- **DECIDED deferred:** cross-page dragging after the multipage Canvas establishes page-aware
  selection/reorder. Define destination, pinned/shared constraints and undo through a command.
- **DECIDED deferred:** real service integrations for settings categories (domains, redirects,
  forms, CMS, analytics, ownership/access, hosting/billing) and account notifications/email.
  Settle each delivery/storage boundary when implementing it; do not imply backend availability
  from category navigation. Configure actual support/demo destinations before enabling them.
- **DECIDED direction:** account identity/persistence first, then sharing/permissions and
  collaborative comments. Current personal notes are local workspace metadata. Moving them
  into shared storage needs ownership, permission and conflict rules; never add them to the
  exported website document as a shortcut. Connect existing placeholder actions only when real.
- **DECIDED direction, representation pending:** editable/generated client Brief. Decide which
  planning metadata should travel with a project and which stays in the workspace; a persisted
  project field requires schema/commands/migration. Do not save a second website model in prose.
- **EXPLORATORY:** live AI assistant activity. Keep AI producing validated commands. Show the
  affected section/element and an activity summary; consider a labelled assistant cursor as
  transient UI. Define cancellation, conflicts and one-batch undo before streaming mutations.
  Do not simulate a collaborator or claim edits occurred before validation/commit.
- **EXPLORATORY:** richer direct text editing for bounded rich-text marks and compound slots;
  define the authoring binding first. Current explicit plain-text/link-label editing is enough
  for the initial reference blocks. Avoid inferring content fields from DOM or arbitrary CSS.
- **DECIDED direction:** a staged export/publish chooser once hosting exists: preflight, then
  host here or download files. Keep Export as the current action; consider Publish & Export
  when both routes are real. Preserve independent file downloads.
- **DECIDED:** separate settings from global Styles as specified in the workspace revision above.
  Today the settings button still opens existing site styles; the new workspace is not built.
- **EXPLORATORY:** Tailwind as an optional authoring dependency after one permitted imported
  component proves the need. Compare adapting its CSS with a scoped compilation path; require
  token/capability mapping, container responsiveness, no reset leakage, dependency declarations,
  identical Canvas/Preview/Next/Vite CSS and deterministic builds. No raw class input for users.
- **EXPLORATORY:** Figma plugin and Webflow Designer export adapters. Start with a single native
  block mapping and explicit unsupported cases; protect editable structure where representable.
  Do not promise arbitrary React conversion, runtime fidelity or round-trip synchronisation.
