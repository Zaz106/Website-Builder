**HISTORICAL SNAPSHOT.** Superseded by the 6 October delivery and current checkpoint. These instructions are context, not an active task.

# Workspace revision — 5 October 2026

**DECIDED direction; NOT IMPLEMENTED.** This records the owner's feedback on the 4 October
workspace implementation. It is a design brief, not a second task queue or an implemented
architecture contract. [ROADMAP.md](../ROADMAP.md) owns sequencing; [CHECKPOINT.md](../CHECKPOINT.md)
records source evidence. Finish planning before starting the next substantial implementation.

Preserve the current neutral editor styling, document/command boundaries, portable blocks,
shared rendering and container queries. Use the supplied brand-guide screenshot as a layout
reference, without copying its unrelated Save button or introducing a new editor theme.

## 1. Project menu and workspace actions

Remove the standalone save indication beside the project name. Give the chevron its own button
and hit area beside, rather than inside, the name input. Autosave remains; preserve visible
failure feedback. File menu Save is available when useful, and Saved is disabled when settled.

The menu contains File, Edit, View, Notifications, a separator, and Help & account. File and
Edit are submenus, not website inspector controls. Extend the existing menu primitive with
separators and accessible nested menus: focus return, Escape, keyboard traversal and safe
pointer movement between parent and submenu. Icons and shortcut hints use existing styling.

- File: New Project, Version History, Save/Saved, Duplicate, Delete. An Open Project entry is
  recommended so locally retained projects remain reachable. Import is deferred in ROADMAP.
- Edit: Undo, Redo and selection-appropriate copy/paste/duplicate actions, with the actual
  supported platform shortcuts. Disable unavailable actions. Never intercept native text
  editing/clipboard operations inside an input or inline text editor.
- View: Brief, Canvas, Flow, AI. These are workspace views; retain separate site viewport
  choices and their existing behavior rather than confusing views with device sizes.
- Notifications: account activity/email integration is future work. No fake unread counts.
- Help & account: Keyboard shortcuts opens a centered dialog; Demo video opens a small
  bottom-right player once a real configured YouTube URL exists; Support needs a real
  destination. A separator precedes Manage Account and Log Out. Account actions remain
  honest placeholders until identity exists. The bottom avatar can invoke the same actions.

**PROPOSED implementation boundaries:** project creation/duplication/deletion and switching
belong to ProjectRepository/workspace orchestration. They must flush or cancel queued saves
before switching or deleting so an old save cannot resurrect a project. New Project is not
the existing reset-the-current-project command. Confirm destructive deletion in its concrete
UI. Version History needs bounded durable local snapshots outside exported website data;
session undo patches are not persistent versions. Begin with explicit checkpoints, not a
full project snapshot for every keystroke. Clipboard payloads require validation, fresh IDs,
and deliberate asset/shared-source handling. Implement these as separate coherent changes.

## 2. Insert and the asset Library

Insert owns the current component catalog/insertion behavior. Library becomes the project's
media/file collection: All / Files / Videos / Images filter, search, filename, preview and a
plus menu for adding files or a named YouTube reference. Preserve right-side replacement.

The current document stores image assets only. A usable image Library first needs deliberate
retention of unused uploads: load currently prunes them. Add commands for removal and a
reference-aware policy; show where an asset is used before removing a referenced asset.
Brand logos must participate in reference accounting once introduced. Correct the current
upload error that directs users to a Library deletion action that does not yet exist.

Uploaded image records and remote image URLs are different today. Show used remote/default
media through a derived inventory where useful; do not copy block fields into a separately
editable asset state. Keep existing raster processing and sanitized SVG support.

**PROPOSED extension:** generic file and video-reference asset variants, schema migration,
validated commands, type-aware picker controls and export requirements. A YouTube asset is a
validated provider/video identifier with a display name, not a downloaded video. Merely
storing it does not make existing image-only blocks accept it. Adapt each supported media
field/block deliberately, including accessibility, responsive size and loading behavior.
Generic files need upload/storage limits, safe filenames and an explicit download-link
consumer. Do not put arbitrary large files into the existing image data-URL path.

## 3. Global brand guide and local inspector

**DECIDED:** one shared brand, shared light/dark logos, up to three font families, and up to
three named colour schemes. Schemes are static authored styling choices, not an automatic
accent-changing runtime. Styles opens a central brand-guide workspace with logo cards,
brand colours and font previews/picker. Remove the existing Site Styles heading, Restart
action and preset presentation from this user flow. Preserve useful bounded global settings.

Global typography roles/type scale, spacing, container widths, radii, borders, buttons and
effects remain reachable through progressive disclosure in Styles. Three chosen families
can be assigned to semantic roles; users should not repeatedly browse a full font catalog
for every heading. Do not remove existing authored style values during migration.

The right Inspector always handles the selected section/slot's content and local layout or
design. With nothing selected it offers a clear selection state, not a duplicate site-style
editor. Add consistent icons and stronger group boundaries for Layout, Headings, Subheadings
and other meaningful groups. Retain inherited/overridden/reset semantics.

**PROPOSED model, to settle before coding:** evolve SiteTheme with shared brand assets and
selected font families, plus stable scheme identities using existing semantic palette roles.
Use an optional bounded section scheme reference resolved by the common renderer; preserve
existing root/slot overrides and light/dark rendering semantics. Define how legacy light/dark
palettes map before migrating. Do not store three independent copies of the whole theme or
introduce unrestricted colour variables. Font choices must integrate with bounded slot
controls and font collection, not just a new picker.

Google's font metadata catalog requires an API key; selected-family CSS requests do not.
Use a server-configured key and cached catalog for browsing rather than requiring every user
to supply one. Load selected families/weights and visible picker samples deliberately;
the editor currently loads all its listed Google families. Preview/export must collect the
same actual usage and work without the catalog key. Respect font licensing and retain local
font support. See [catalog API](https://developers.google.com/fonts/docs/developer_api) and
[CSS API](https://developers.google.com/fonts/docs/css2).

## 4. Layers and the collapsible left panel

Use full-width rows with a stable icon/label/action grid. Indentation indicates hierarchy
without making semantic element rows look like a separate narrow list. Keep expansion,
visibility, shared/pinned indicators, reorder, page context and selection. Reflect the
block's declared slots; do not invent a DOM tree or another persisted layer model.

The rail remains visible. Give tools square, consistent hover/focus targets with icon and
label. Clicking a rail tool opens its panel; clicking the active tool can collapse it, with
a separate discoverable close affordance if useful. The adjacent panel, including project
name, collapses with a subtle reduced-motion-aware animation. Selection and project data
survive collapse. Recalculate usable canvas bounds while preserving camera context.

## 5. Site settings workspace

Provide a dedicated settings view, separate from the global style guide, with General,
Domains, Redirects, Forms, CMS, Discoverability, Analytics, Ownership & Access, and Hosting &
Billing. Keep page-specific settings accessible from page context and within settings.

Start with functioning existing project/page settings. Expand persisted metadata only with
schema migrations, commands and both export targets accounted for. Production URL, locale,
favicon, canonical/social/indexing settings belong to the site where applicable. Domains,
ownership and billing connections belong to account/hosting services and must not leak into
portable website data. Redirect configuration needs target/hosting-specific delivery rules.
Forms require delivery/storage/spam policy; CMS requires a separate product/data decision.
Unimplemented categories must clearly state availability and avoid fake operational controls.
Their full backends are not prerequisites for the portfolio or Header.

## 6. All pages on one Canvas

**DECIDED:** show multiple editable page frames in one canvas world. Preserve activePageId as
focus/editing context, not a filter that hides other pages. Each frame uses the existing
PageRenderer and actual selected CSS viewport width; zoom never changes responsive layout.

**PROPOSED smallest implementation:** deterministic page arrangement and labels, editor-only
frame offsets, page-aware selection/measurement/scroll targets, and in-page section reorder.
The current single frame/camera/drag assumptions must be adapted together. Fix ID uniqueness
and navigation first. Clicking another frame updates page context; selecting a shared instance
still edits its canonical source coherently. Cross-page dragging is a separate behavior and
command decision, not an accidental consequence of sharing a world. Measure several realistic
pages before adding virtualization or complex free-form frame persistence.

## 7. Readiness review and quality boundaries

This is a source-level architectural review, not visual/accessibility certification of all
39 variants. Two stable contract examples and 37 legacy variants do not constitute a fully
production-reviewed catalog.

- Document/commands: sound central model and atomic undo; bounds, dispatch validation,
  default reference resolution, identity and capability enforcement still need repair.
- Projects: local repository exists; project lifecycle UI, save coordination, persistent
  versions and validated clipboard are missing. Keep these separate from website runtime.
- Brand/design: bounded inheritance exists; brand assets, three schemes and selected-font
  integration need migration/resolver work. Avoid duplicate global control entry points.
- Assets: processed images/SVG exist; retention, removal, inventory and additional asset
  kinds are missing. Make Library trustworthy before more media-consuming blocks.
- Canvas/Layers: selection, slots, reorder, inline bound text and Interact exist; multipage
  geometry and clearer hierarchy are pending. Rich text/compound direct editing remains later.
- Links/Flow: typed page/section targets and derived graph exist; visibility/default parity,
  broken destinations, click semantics and hash navigation remain repair work. Keep read-only
  Flow until these projections are reliable.
- Blocks/runtime: legacy headers use label lists rather than production navigation; intrinsic
  state declarations exist, but each interactive block needs semantic/keyboard review.
  Demonstration forms are not a form delivery service. Build approved reference blocks rather
  than certifying legacy variants through a metadata label.
- AI: existing edits produce commands; strengthen validation first. Live activity/cursor,
  cancellation and conflict rules are future UI/runtime work, not uncontrolled generated code.
- Preview/export: common portable renderer and both targets exist; strengthen multipage/hash
  tests, report missing blocks rather than silently omitting them, and add preflight. Vite
  needs crawlable per-route output before production SEO claims; metadata/image optimization,
  keyboard checks and visual parity remain incomplete.
- Settings/sharing: local personal notes exist. Accounts, collaborative comments, notifications,
  billing, domains, hosting, CMS and real form delivery are separate service/product milestones.
  Expose only honest availability; do not build these to unblock basic website authoring.
- Tests: lint/types/unit/browser/export-build gates exist. Add regression tests for confirmed
  defects and representative multipage interactive exports. New menus need focus/shortcut
  checks; new brand/media schema needs migration/undo/export checks. Preserve tested desktop
  editor widths and generated-site viewport coverage.

Tailwind component intake and Figma/Webflow adapters remain exploratory in ROADMAP. Neither
is needed for this workspace revision. Any permitted imported component must still become a
portable native block with declared capabilities and deterministic export dependencies.
