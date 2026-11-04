**DELIVERY HISTORY.** Completed scope and verification at 6 October 2026. Use [the active checkpoint](../CHECKPOINT.md) for later status.

# Repository checkpoint

## Core repairs and workspace delivery — 6 October 2026

**COMPLETE for the user's clarified scope:** core validation and Flow/navigation repairs,
and the October 5 local workspace revision. **Header v1 was explicitly excluded.**
The editor shell Header is workspace chrome, not the planned portable website Header block.

The prior verification and implementation brief are preserved in [archive/](README.md).
[ROADMAP.md](../ROADMAP.md) is the pending queue. Historical document instructions do not authorize
new work. This delivery includes pre-existing uncommitted workspace changes; no commit was
created and the original base commit alone does not represent this working tree.

## Closed and archived

- Core commands parse the shared contract at every reducer call, with internal reset support;
  failed dispatch batches roll back atomically. Page/section creation/load enforce valid unique
  IDs. Declared field bounds/options/nested shapes and repeater identities are normalized.
  Safe partial URL typing is retained; dangerous schemes are rejected. Reference defaults use
  the same resolvers, and both replacement paths enforce root/slot override capabilities.
- Flow derives declared/default-resolved visible links, excludes hidden sources/shared usage,
  diagnoses missing/hidden destinations, and inventories mail/phone/relative/attachment links.
  Page duplication deliberately preserves authored targets. Preview respects native modified,
  target and download clicks; Vite coordinates page/hash/direct/history navigation. Unknown
  visible blocks and missing referenced export assets stop export with useful diagnostics.
- Workspace: accessible File/Edit/View project submenus; save errors remain visible; New/Open/
  Duplicate/Delete drain queued saves under a busy lock. Save and explicit local Version History
  work; snapshots are bounded to ten and three million serialized characters. Restore first
  snapshots current content. Selection clipboard validates content/assets, uses fresh IDs and
  detaches shared ownership; conflicts fail atomically.
- Separate Insert and media Library; search/type filters/upload/plus menu; retained valid unused
  media, derived remote/default usage and reference-aware removal. Files are bounded PDF/TXT/
  CSV/ZIP downloads; YouTube records are named canonical links, not embedded video players.
  Core storage cap is 25 MB encoded and individual files are capped at 2 MB.
- Schema v5 brand guide: shared light/dark logos, up to three named schemes and selected families,
  semantic role assignment, preserved authored palettes/typography/styles. Used schemes cannot
  be removed from the UI. Actual fonts/weights are collected in editor/Preview/exports. The full
  cached Google catalog uses a server key; included fonts and exports do not require it.
- Dedicated settings workspace with real local project/page/SEO fields and clearly unavailable
  service categories. Local Inspector fallback, group/element icons, page-aware Layers and
  reduced-motion-aware collapsible panel. All pages render in one Canvas; geometry/selection/
  in-page reorder follow page context, page switching preserves zoom, shared edits/undo refresh
  every frame. Existing notes, inline text, viewport controls and Interact remain.

Source ownership and compatibility are documented in [ARCHITECTURE.md](../ARCHITECTURE.md),
[BLOCKS.md](../BLOCKS.md), [DESIGN.md](../DESIGN.md), [EDITOR_DESIGN.md](../EDITOR_DESIGN.md),
[FLOW.md](../FLOW.md) and [EXPORT.md](../EXPORT.md).

## Verification

- `npm run check`: PASS — lint, TypeScript, 331 tests in 23 files.
- `npm run test:browser`: PASS — 27 browser tests, including local versions/lifecycle,
  media retention/removal, keyboard submenus, brand/settings separation, multipage shared
  edits/undo/zoom, existing notes and responsive editor themes from small desktop to 4K.
- `npm run build`: PASS — editor production build and API routes.
- `npm run test:exports`: PASS — generated two-page Next and Vite builds plus browser
  runtime checks for cross-page hashes, direct loads, history, new tabs and an accordion.
- Visual evidence inspected in light/dark at a short desktop. These checks are not an
  exhaustive accessibility, security, performance or legacy-catalog certification.
- Full keyed Google catalog service was not exercised with a live key; included fallback is
  implemented. Browser tests use loopback with an overridable port after Windows rejected
  wildcard/default bindings. Browser-local persistence remains subject to quota/device loss.

## Still at the checkpoint

1. Portfolio reference blocks: actual approved visual inputs/provenance and first component
   acceptance remain pending. Existing 39 variants are not a certified portfolio library.
2. Production Header v1, its Flow integration and responsive/keyboard states: untouched by
   this request. Deliver real keyed navigation/home/logo/CTA links and container-responsive
   accessible menu behavior before calling it production-ready.
3. Hero/page-library quality, publishing metadata/preflight, crawlable Vite routes, reference
   block accessibility and performance budgets remain in ROADMAP.
4. Project import, cross-page dragging, service backends (domains/forms/CMS/account/hosting/
   analytics), sharing/collaboration, configured support/demo links and generated Brief are
   deferred. File/video link assets do not certify legacy consumer accessibility or add
   an embedded-video block. Figma/Webflow/Tailwind intake remains exploratory.
