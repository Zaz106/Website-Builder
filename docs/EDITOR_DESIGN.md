# Editor design system

Implemented editor presentation contract. Website styling and inspector command semantics remain in [DESIGN.md](DESIGN.md). This contract replaces the earlier flat-editor proposal; it does not authorize unrelated feature changes.

## Visual formula

Keep the existing regions and workflows. Use readable type, solid neutral surfaces, thin boundaries and restrained highlights. Light mode combines a muted-white workspace with white panels; dark mode uses near-black and neutral charcoal, informed by Linear. All surface, text and border neutrals have equal RGB channels. Hover/selected fills use a soft wash of the same Export blue. Shadows are reserved for floating panels and popovers; buttons stay flat, with quiet neutral borders where needed for separation and no sheen.

Shopify and Elementor were visually inspected during the refresh. Their clear hierarchy, comfortable controls and restrained surface treatment informed the direction; their marketing-page layouts were not copied into the editor. GoDaddy returned an access block and WeTransfer did not render a usable reference, so neither is claimed as visually reviewed.

## Tokens and sizing

`src/editor/editor.css` owns `--editor-*` tokens. Use them in CSS Modules; never introduce local light/dark palettes. Site variables are a separate system.

- Everyday text and controls: `--editor-text-size`, 14px at the default root size.
- Supporting copy and metadata: `--editor-detail-size`, 12px. Do not use it for primary actions.
- Panel headings: `--editor-heading-size`, 16px. Use Instrument Sans consistently for UI copy and headings, matching the Add menu’s style and natural letter spacing; use weights 400/500.
- Standard controls: 36px minimum height. Compact controls and Reset/Remove: 32px minimum height. Allow content to increase height; do not shrink text or compress line height to fit.
- Prefer 8px spacing steps, with 4px and 2px adjustments. Shared spacing tokens cover 4, 8, 12, 16 and 24px.
- Controls/popovers use 8px radii; inner treatments use 4px; floating panels use 12px. The established bottom toolbar retains its 10px outer / 6px inner radii.
- Keep the left panel at 280px and inspector at 320px. The header and root grid share `--editor-header-height`: 60px normally, growing together when text is enlarged.
- Floating inspector and block flyout share 16px top/bottom clearance; keep their widths and horizontal 8px gaps. The left project heading has 24px top padding. Beta uses 10px metadata type.
- Collapsible group header padding remains unchanged when toggled. Auto/Site and Reset reserve the same action footprint. Toggle thumbs retain equal 3px end clearances.
- The bottom toolbar retains 32px controls, 16px icons, its existing zoom label and spacing. Only at narrow desktop widths does it wrap, preserving order and access without passing underneath the inspector.

Use existing Button, TextInput, TextArea, Select, Segmented, Field, Row, Group, Slider, Toggle and Menu primitives. Extend these before adding domain-specific styling. Normal and ghost buttons have no shadow or inset highlight. Export and other primary actions use a dedicated blue action token with white text. Hover blue is darker, preserving contrast. Both themes use Export blue (#006fce) for all action, text, slider and selection accents. Slider thumbs and filled tracks use selection blue.

## Theme behaviour and boundaries

The header toggle immediately beside AI switches light/dark and names its next action for assistive technology. Preference is `system | light | dark`, stored under `builder:editor-theme`. With no explicit choice, changes to the OS preference are followed. Explicit choices persist; unavailable storage leaves a working session-only choice. Storage events synchronise other editor/preview tabs. Removing the preference returns to system mode.

A small static head script resolves preference before first paint. React subscribes through `useEditorTheme`; the document's `data-editor-theme` attribute is the single theme boundary. Portalled menus inherit the same tokens rather than snapshotting a theme when opened. Native control colour-scheme is scoped to editor chrome; the rendered site's previous scheme remains unchanged.

This preference is not a project command, does not enter undo history, and is never included in saved projects or exports. Website fonts, colours, rendering, block definitions and schema v4 remain independent. Theme changes must not alter site markup or computed typography/colours.

## Component and interaction rules

- Preserve inspector scope, colour-picker layout, full font menu, optional visibility and shared-section behaviour. Component and element names share a single heading row, separated by a vertical divider; descriptions keep the same vertical position.
- Content fields belong only on Content; appearance controls belong only on Design. Visibility groups come last on Design, including site-wide eyebrow visibility. Declared optional element eye controls remain available for restoration.
- Composite inputs (number/unit, search/icon, layer name) show one focus outline around their container, with none around the inner input.
- Light canvas uses muted white (#f8f8f8); dark canvas (#202020) is lighter than panels (#141414).
- Layers matches Add’s 14px medium text, 36px rows, natural tracking and spacing. Retain dragging, pinned/shared indicators, category metadata, selection, hide/show and restoration. Shared headings match Pages/Layers headings.
- Use small Lucide icons beside site colour modes and alignment choices. Restart uses an accessible icon button and retains its second-click confirmation.
- Reset and Remove remain distinct actions beside their relevant field/group. Use readable labels, sufficient line height and non-shrinking action targets.
- Group related fields with consistent gaps/separators. Long labels wrap; text fields can scroll internally. Do not hide essential actions to fit a fixed row.
- Keep hover, keyboard focus, pressed, disabled, selected, error and saving states legible in both modes. Focus must work in portals as well as the shell.
- Preserve reduced-motion handling. Do not animate the entire theme switch; existing brief control transitions may still run.
- Intrinsic colour ramps, image handles and website thumbnail backing colours are deliberate exceptions to chrome palette tokens.

## Icons

Lucide remains the application icon family, confirmed by the owner after comparing Phosphor. Brand marks stay unchanged. The temporary comparison was removed; no Phosphor dependency is needed.

## Acceptance checks

Run `npm run check`, `npm run build`, `npm run test:browser` and `npm run test:exports` for a theme-wide change. Browser theme tests cover system and explicit preferences, first paint before hydration, storage failures, open portals, cross-tab preview, unchanged site output/history, supported desktop widths and enlarged text. Existing tests cover editing, restoration, persistence, repeated content and all four canvas widths.

Visual review includes site/section/element inspectors, image actions, colour/font menus, Pages/Layers/Add, block flyout, Flow, AI dialog, export menu, preview and the preserved bottom toolbar. Do not describe these checks as a completed axe/Lighthouse audit.
