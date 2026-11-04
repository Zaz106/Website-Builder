> **LEGACY snapshot.** Superseded by [current contracts](../README.md) and [ROADMAP](../ROADMAP.md). Historical claims and next-step instructions below are not current guidance.

# Editor visual refresh

The earlier broad flat-editor proposal has been replaced by a refinement of the existing UI. The implemented contract is [EDITOR_DESIGN.md](../EDITOR_DESIGN.md).

## Approved scope

- Light and charcoal dark themes, a persisted editor-only toggle beside AI, and accent-blue Export.
- Readable 14px controls, 12px supporting details, 16px headings, 36px standard / 32px compact targets, and spacing based on 8px with 2px/4px adjustments.
- Semantic tokens and the existing shared control library across shell, panels, inspector, picker, Flow, AI, menus and preview chrome.
- Preserve established workflows, panel placement/widths, current logo, colour-picker composition and bottom-toolbar density. Correct cramped Reset/Remove actions.
- Keep Lucide; the owner confirmed this choice after comparing Phosphor.

## Delivery stages

1. Capture baseline and inspect available reference sites.
2. Establish shared tokens, editor preference and first-paint theme resolution.
3. Adopt shared controls and theme tokens across editor surfaces.
4. Review narrow windows, enlarged text, keyboard paths and both themes; run regression/build/export gates.
5. Update the implementation contract and handover with evidence and remaining limitations.

These stages preserve schema v4, command semantics, the shared renderer, blocks and exported website appearance. Link simplification, responsive site-sizing changes and new block features remain separate work. Further composition changes need a deliberate request rather than this retired proposal.
