**HISTORICAL SNAPSHOT.** Superseded by the 6 October delivery and current checkpoint. These instructions are context, not an active task.

# Repository checkpoint

## Verification and archive review — 5 October 2026

**NOT COMPLETE THROUGH HEADER V1.** The completed documentation reconciliation and
4 October workspace delivery are archived as history. The pre-Header repairs,
5 October workspace revision, portfolio reference blocks and production Header v1
remain open. No application implementation was changed by this verification pass.

Reviewed the current working tree based on commit
`405ed4ce7ddb1dcd4f60fb509c580153545e4664`; substantial pre-existing uncommitted
application/documentation changes remain. This commit alone does not represent the
delivered workspace. The editor's `src/editor/shell/Header.tsx` is workspace chrome,
not the planned portable website Header v1 block.

[ROADMAP.md](../ROADMAP.md) remains the authoritative pending queue. This checkpoint
records verification status and closure criteria; it does not introduce another plan.
[WORKSPACE_REVISION.md](../WORKSPACE_REVISION.md) remains active because its requested
changes are not implemented. Historical instructions are context, not new user requests.

## Closed and archived

The [checkpoint history](CHECKPOINT_2026-10-01_TO_05.md) preserves the complete
1 October audit, 4 October implementation report and 5 October planning recheck.
Archiving an audit means its review is finished, not that all defects it found are fixed.

- **Documentation reconciliation complete:** architecture, block/design, Flow/export and
  editor contracts have separate owners; ROADMAP contains pending work. Earlier flat-editor
  and open-decision plans are already archived. Their chronology remains available.
- **4 October workspace delivery implemented:** Site/Layers/Styles/Library rail; Brief
  placeholder/live outline, Canvas/Flow/AI navigation; account/share availability dialogs;
  right-side replacement picker; expandable semantic Layers; bound plain-text/link-label
  canvas editing; zoom dropdown; project-scoped personal notes with storage-failure fallback.
  Existing viewport, undo/redo, Interact and keyboard workflows remain.
- **Boundaries retained:** schema v4; inline content saves issue `section.updateProps`;
  notes stay outside website data/history/export. Account, sharing and Brief placeholders
  are not completed services.

Source evidence: [shell](../../src/editor/shell/ToolRail.tsx),
[inline editing](../../src/editor/canvas/inlineText.ts),
[notes](../../src/editor/notes/personalNotes.ts) and
[workspace browser coverage](../../tests/browser/workspace.spec.ts).
The separate October 5 revision is not included in this delivery closure.

## Still to do through Header v1

### 1. Core validation and reference contracts — OPEN

Source inspection reconfirms these gaps; the earlier six temporary reproductions are
historical evidence, not tests rerun or retained by this pass.

- Normal dispatch calls the reducer without command-schema parsing. Enforce the shared
  boundary while explicitly supporting internal `project.reset` and atomic failed batches.
- Enforce select membership, number/text/list/repeater bounds and nested scalar shapes,
  with a deliberate partial-typing and saved-document compatibility policy.
- Enforce valid unique page/section IDs on creation, duplication and load. Current
  `page.add` accepts caller IDs; project schema checks slug uniqueness, not ID uniqueness.
- Resolve missing/wrong-shaped image/link defaults, including repeater defaults, through
  the same resolvers as stored references.
- Sanitise overrides on both replacement paths; enforce root background/spacing/width
  capabilities at the command/resolution boundary.

Evidence: [dispatch](../../src/editor/store/projectStore.ts),
[field handling](../../src/core/blocks/define.ts),
[commands](../../src/core/commands/apply.ts),
[project schema](../../src/core/project/schema.ts),
[overrides](../../src/core/theme/overrides.ts) and
[section rendering](../../src/renderer/SectionRenderer.tsx).
Acceptance and compatibility requirements: ROADMAP section 1.

### 2. Flow, navigation and export integrity — OPEN

- Derive links from declared/default-resolved and visible content. Current raw-prop scanning
  includes hidden optional actions/sections and hidden shared instances; hidden destination
  anchors are still treated as present. Include the documented link kinds and broken targets.
- Preserve Preview modified/new-tab click semantics; coordinate generated Vite page/hash
  navigation, direct loads and back/forward. Decide copied-page self-link retargeting.
- Add multipage interactive export/navigation fixtures. The existing generated-build fixture
  is one page and cannot establish those guarantees.
- Stop silently omitting unknown blocks from exports; report actionable diagnostics. Full
  publishing preflight/SEO remains the separate ROADMAP publishing-quality milestone.

Evidence: [Flow](../../src/core/project/flow.ts),
[Preview](../../src/editor/preview/PreviewApp.tsx),
[export templates](../../src/export/templates.ts) and
[export assembly](../../src/export/buildExport.ts).
Retain the existing typed links and derived graph; see [FLOW.md](../FLOW.md) and
[EXPORT.md](../EXPORT.md) for current limitations.

### 3. October 5 workspace revision — OPEN

The detailed [revision brief](../WORKSPACE_REVISION.md) remains active. ROADMAP section 2
sequences these changes:

- Project chevron and accessible nested File/Edit/View menus; separate Insert/media Library;
  collapsible panel, clearer Layers/inspector groups and local-only Inspector fallback.
- New/Open/Duplicate/Delete with queued-save coordination; useful Save/Saved; bounded durable
  versions and validated selection clipboard. Existing session undo is not Version History.
- Retain unused uploaded images; reference-aware removal and searchable media inventory.
  Generic files/video references need explicit asset kinds, consumers and migration.
- Shared light/dark brand logos, up to three schemes and three font families. Settle legacy
  mapping, font validation/collection and schema migration before implementing the picker.
- Dedicated settings workspace, starting with real local project/page settings.
- Multipage Canvas with page-aware geometry/selection/reorder and coherent shared edits/undo.

Current evidence: [left panel](../../src/editor/shell/LeftPanel.tsx) still has save status,
[rail](../../src/editor/shell/ToolRail.tsx) still maps Library to block insertion,
[right panel](../../src/editor/shell/RightPanel.tsx) still falls back to site styles,
[Canvas](../../src/editor/canvas/Canvas.tsx) uses one active page,
[asset pruning](../../src/core/project/assets.ts) removes unused uploads, and
[theme schema](../../src/core/project/schema.ts) still stores two palettes and heading/body fonts.
Service backends and cross-page dragging remain separately deferred.

### 4. Portfolio reference blocks — OPEN; visual input pending

ROADMAP section 3 places approved portfolio reference blocks before general Header v1.
The current registry contains the existing 39 variants (37 legacy, two stable contract
examples), not a new approved portfolio library. Inspect the actual designs/assets from
the referenced portfolio brief and settle the first component before porting. This audit
does not certify or invent that external design. Use the agreed static accent.

### 5. Production Header v1, derived Flow and responsive states — NOT IMPLEMENTED

Only [nav-a](../../src/blocks/nav/nav-a/NavA.tsx) and
[nav-b](../../src/blocks/nav/nav-b/NavB.tsx) are registered navigation variants. They render
comma-separated labels as spans; nav-a's CTA is a div. Neither is production Header v1.

To close ROADMAP sections 4–6 together:

- Deliver real keyed navigation links, a home-linked image/text logo with bounded sizing,
  zero/one/two independently styled CTAs and meaningful named slots.
- Keep saved legacy variant compatibility; verify shared edit/detach and undo.
- Make logo/nav/CTA links appear in corrected derived Flow on every visible shared instance.
- Implement container-responsive burger/panel behavior, semantic buttons/anchors, ARIA,
  keyboard/Escape/focus return, closed-panel focus safety and close-on-navigation.
- Verify forced preview states and intrinsic behavior in Canvas, Preview, Next and Vite at
  390/768/1280/1920px, with long labels, enlarged text and reduced motion.

Header is not complete before Flow and mobile/keyboard acceptance pass. Hero and the
remaining page library follow it; publishing/services/exploratory work remains in ROADMAP.

## Fresh verification

- `npm run check`: **PASS** — lint, TypeScript and 315 tests in 18 files.
- `npm run test:browser`: **PASS** — all 23 tests, including the six workspace tests.
  Existing coverage exercises themes, supported editor widths, notes persistence/fallback,
  inline save/cancel/undo/repeated content, Layers and replacement placement.
- No new app build or generated Next/Vite build was run in this documentation-only pass.
  Earlier successful build/export results remain dated evidence in the archive.
- This is source and existing regression verification, not exhaustive visual,
  accessibility, security or production readiness certification.
