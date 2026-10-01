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
- At 1440–1920 CSS pixels, keep the established 280px structure panel, 320px inspector, 348px picker and 60px header. Responsive tokens adjust these outside that range; see below. Header and root grid always share `--editor-header-height`.
- Floating inspector and block flyout share 16px top/bottom clearance; keep their widths and horizontal 8px gaps. The left project heading has 24px top padding. Beta uses 10px metadata type.
- Collapsible group header padding remains unchanged when toggled. Auto/Site and Reset reserve the same border-box width (at least 64px or five everyday-text units), so font fallback cannot shift the controls. Toggle thumbs retain equal 3px end clearances.
- The bottom toolbar retains 32px controls, 16px icons, its existing zoom label and spacing. Only at narrow desktop widths does it wrap, preserving order and access without passing underneath the inspector.

Use existing Button, TextInput, TextArea, Select, Segmented, Field, Row, Group, Slider, Toggle and Menu primitives. Extend these before adding domain-specific styling. Normal bordered controls have no shadow or inset highlight, and hover changes their border to blue without a blue fill. Borderless menu/ghost controls retain soft blue hover fills. Use `ResetButton` for every reset: field inheritance, element, background, site role and all-design resets. It wraps the shared borderless yellow action variant. Remove/Delete use the borderless red danger variant. Never create another local reset class; keep Auto/Site and Reset footprints equal. Export and other primary actions use the mode’s blue action and contrast-tested foreground tokens. Light mode keeps its approved #006fce blue, darker #005eb3 primary hover and white primary foreground. Dark mode uses #4c9ffe consistently for actions, accent text, borders, sliders and focus, with #69b0ff primary hover and #071522 foreground for contrast. Hover/selected washes derive from each mode’s own blue; keep base surfaces neutral. Slider thumbs and filled tracks use selection blue. Sliders have a 36px pointer target, 8px rounded track, 20px thumb and 36px number/unit field.

## Responsive shell

Responsiveness uses CSS viewport space, not monitor inches, devicePixelRatio or user-agent detection. OS/browser scaling already maps physical pixels to CSS pixels. A 4K display at 200% scaling may expose the same 1920px workspace as a Full HD display; do not scale it twice. Do not use a CSS transform or change the document font size to zoom the entire app.

- Minimum supported viewport is 1024 CSS pixels. Keep the existing desktop gate below that.
- 1024–1199px: structure panel 240px, inspector 300px; header navigation participates in layout rather than absolute centring.
- 1200–1439px: structure panel 260px, inspector 320px.
- 1440–1920px: preserve the approved baseline dimensions and 14/16/12px type.
- Above 1920px: bounded fluid growth, capped at 3840px: structure panel 360px, inspector 440px, picker 420px, everyday text 16px, headings 18px, details 13px, standard controls 40px and compact controls 36px. Header grows up to 68px. The bottom toolbar deliberately retains its 32px targets and 16px icons. Caps prevent oversized chrome on larger viewports.
- At heights of 720px or less, reduce project-heading whitespace and floating-panel clearance to 8px; inspector and picker bodies scroll. AI stays within the viewport and scrolls internally. Essential controls stay available.
- CSS owns panel-width and type tokens in editor.css. Shell, picker and toolbar consume them. Do not repeat dimensions in JavaScript: shell/layout.ts measures the actual inspector occlusion for page/Flow camera fit, zoom centres and selection clamping.
- Resizing preserves camera zoom and the world point at the workspace centre. Fit is an explicit user action and uses the new usable area. Editor resizing must not change the rendered site’s viewport, typography, schema or exports.
- Toolbar wrapping follows remaining canvas width; it must never extend under the inspector. Long labels wrap within fields; sidebar names may ellipsise with the full name available via a title. Keep numeric inputs wide enough for scaled type and units.
- Block thumbnails measure their own available width, while rendering their source at the same 1280px width. Fonts, menus, portals and dialogs use shared typography tokens rather than local pixel overrides.

For new features, start with shared controls and tokens, then verify minimum width, short height, large viewport and enlarged text. Never introduce a second palette, fixed inspector-offset constant, competing button class or a blanket DPI multiplier.

## Theme behaviour and boundaries

The header toggle immediately beside AI switches light/dark and names its next action for assistive technology. Preference is `system | light | dark`, stored under `builder:editor-theme`. With no explicit choice, changes to the OS preference are followed. Explicit choices persist; unavailable storage leaves a working session-only choice. Storage events synchronise other editor/preview tabs. Removing the preference returns to system mode.

A small static head script resolves preference before first paint. React subscribes through `useEditorTheme`; the document's `data-editor-theme` attribute is the single theme boundary. Portalled menus inherit the same tokens rather than snapshotting a theme when opened. Native control colour-scheme is scoped to editor chrome; the rendered site's previous scheme remains unchanged.

This preference is not a project command, does not enter undo history, and is never included in saved projects or exports. Website fonts, colours, rendering, block definitions and schema v4 remain independent. Theme changes must not alter site markup or computed typography/colours.

## Component and interaction rules

- Preserve inspector scope, colour-picker layout, full font menu, optional visibility and shared-section behaviour. Component and element names share a plain heading row, separated by a vertical divider; descriptions keep the same vertical position. Block renaming is no longer offered; existing stored layer names still display.
- Content fields belong only on Content; appearance controls belong only on Design. Visibility groups come last on Design, including site-wide eyebrow visibility. Declared optional element eye controls remain available for restoration.
- Composite inputs (number/unit, search/icon) focus on the container border: a blue border plus a 1px inset ring, with no external offset or inner-input outline. Plain inputs and dropdowns use the same treatment; hover borders use accent blue.
- Canvas colours follow the owner-tuned neutral tokens. Its top-left corner uses the 12px panel radius, with the panel colour behind the curve.
- Layers matches Add’s 14px medium text, 36px rows, natural tracking and spacing. Retain dragging, pinned/shared indicators, category metadata, selection, hide/show and restoration. Shared headings match Pages/Layers headings.
- Use small Lucide icons beside site colour modes and alignment choices. Restart uses an accessible icon button and retains its second-click confirmation.
- Reset and Remove remain distinct actions beside their relevant field/group. Use readable labels, sufficient line height and non-shrinking action targets.
- Group related fields with consistent gaps/separators. Long labels wrap; text fields can scroll internally. Do not hide essential actions to fit a fixed row.
- Keep hover, keyboard focus, pressed, disabled, selected, error and saving states legible in both modes. Focus must work in portals as well as the shell.
- Use subtle 120–160ms colour/border transitions and existing short control/popover motion. Respect reduced-motion preferences; no large animated theme overlay.
- Intrinsic colour ramps, image handles and website thumbnail backing colours are deliberate exceptions to chrome palette tokens.

## Icons

Lucide remains the application icon family, confirmed by the owner after comparing Phosphor. Brand marks stay unchanged. The temporary comparison was removed; no Phosphor dependency is needed.

## Acceptance checks

Run `npm run check`, `npm run build`, `npm run test:browser` and `npm run test:exports` for a theme-wide change. Browser theme tests cover system and explicit preferences, first paint before hydration, storage failures, open portals, cross-tab preview, unchanged site output/history, 1024×600 through 3840×2160, 1×/2× pixel density, dark primary contrast. Review enlarged text separately; the current refresh was also manually checked at 200% text size. Existing tests cover editing, restoration, persistence, repeated content and all four canvas widths.

Visual review includes site/section/element inspectors, image actions, colour/font menus, Pages/Layers/Add, block flyout, Flow, AI dialog, export menu, preview and the preserved bottom toolbar. Do not describe these checks as a completed axe/Lighthouse audit.
