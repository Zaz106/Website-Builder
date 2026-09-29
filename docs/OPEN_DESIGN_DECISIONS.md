# Open design decisions before and during the editor redesign

These items are intentionally recorded rather than rushed into the current corrective pass.

## Link editing

Structured page and section targets are the correct data model and should stay. The current link
editor exposes too much of that model at once. During the redesign, test a simpler default flow:
choose a page, optionally choose a section, with external URL and new-tab behavior behind a clear
secondary choice. Do not replace structured targets with ambiguous free text.

## Responsive sizing

The current bounded controls often store a desktop pixel value and rely on `clamp()` for font
scaling. This is not enough for padding, control height, gaps and media sizing. Before adding more
size controls, define one responsive value model and test it on buttons, headings, section spacing
and images.

Recommended direction:

- Use a 4px spacing scale for discrete UI choices, expressed as `rem` in output CSS.
- Use `clamp(min, fluid, max)` for typography and large spacing where continuous scaling helps.
- Continue using container-query units because blocks respond to their rendered canvas width.
- Let a user set a base value plus an optional mobile override; derive tablet/laptop values unless
  a real block proves that four independent values are necessary.
- Cap button height and horizontal padding separately so a desktop button cannot remain oversized
  at 390px.
- Show the computed value for the active viewport in the inspector and include reset/inheritance.
- Test long labels, zoom, 200% text size and every supported canvas width before accepting a scale.

## Image sizing

Aspect ratio and focal point are useful. A generic width slider can fight the section content width,
grid allocation and responsive stacking. Prototype named sizes (`content`, `wide`, `full`) or a
bounded max-width control on image slots, then validate it across split and full-bleed layouts.
Do not add absolute width and height controls that distort images or overflow mobile canvases.

## Image overlay

Per-image filters have been removed from normal controls. A tint overlay may be useful, using the
same direct colour picker and 1% opacity control as background images. It needs a wrapper-safe
renderer contract and contrast/stacking tests before it becomes a general image-slot capability.
