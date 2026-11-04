# Flow, links and component behaviour

## IMPLEMENTED: two views of one document

Canvas renders the document. `siteFlow(project, registry)` in `core/project/flow.ts` derives
page nodes, shared-component nodes, link summaries, broken-link counts and deduplicated page
edges. `flowDepths` groups pages by clicks from home and identifies unreachable pages. Shared
source edges contribute to pages using that source. `editor/flow/FlowView.tsx` presents this
read-only data; only its pan/zoom lives in editor state. There is no persisted graph.

Links are stored in `LinkValue = { label, href, newTab? }`. `core/blocks/links.ts` already has
a typed `LinkTarget` union: none, page, external, email and phone. Internal targets are
encoded as `page:<pageId>[#<sectionId>]`, not literal slugs. `parseLinkTarget` and
`formatLinkTarget` are the editing boundary. Keep this abstraction; Header v1 does not need
a second object-valued link model.

`pageLinkResolver` resolves current slugs at render/export time. Same-page targets become
`#section`; cross-page targets become `/slug#section`. Deleted pages resolve to `#`; deleted or hidden
sections fall back to their page path. Flow reports missing references separately. Literal
relative paths remain accepted for compatibility but do not gain ID stability.

`FieldControl` edits label and typed destination, including a visible-section picker. Edits
use normal content commands, including links in repeaters and shared sections. Simplifying
this UI later does not require replacing the storage model.

## IMPLEMENTED: intrinsic behaviour and preview states

Definitions may declare `states` with labelled options and read-only `behaviours` with trigger,
event, effect and optional state name. Authors implement behaviour inside the portable block;
these declarations do not execute it. FAQ blocks demonstrate the contract. Users do not
manually wire basic accordion or burger behaviour.

Forced preview states live in `editorStore.previewStates`, keyed by section instance. They
pass through PageRenderer to the optional `state` prop; the block must let forced state win
over its runtime state. Inspector preview controls and Interact mode already exist. Select
mode intercepts clicks for selection; Interact allows intrinsic behaviour but still prevents
anchor navigation. Canvas form submission is prevented in both modes.

## Declared projection and navigation

Flow derives links from declared fields merged with resolved defaults. Slot visibility gates
optional actions; hidden sources and shared instances contribute no edges. Hidden/missing
destination anchors are broken. Email, phone, literal local anchors/routes and file/YouTube
references appear in summaries. Relative URLs retain their compatibility behavior but are not
ID-stable. The projection is an inventory, not arbitrary component-code analysis.

Preview preserves target/download/modifier/native new-tab behavior. Generated Vite coordinates
route/hash rendering, direct loads and history scrolling; Next uses native anchors. Two-page
export runtime fixtures exercise navigation, new tabs and an intrinsic accordion.

Page duplication deliberately preserves authored link targets, including links to the original
page. New instance IDs do not imply self-link retargeting. Users can explicitly edit targets.
Legacy interactions remain reserved and have no renderer/Flow consumer or binding commands.

## DECIDED BUT NOT IMPLEMENTED

Flow must describe actual project behaviour and remain derived. Future Flow edits must issue
the same validated commands as Inspector/AI edits. Reuse the declared projection and destination checks for future editable wires. Keep authored intrinsic behaviour separate from configurable
actions such as opening overlays. Work order and acceptance cases are in
[ROADMAP.md](ROADMAP.md), including navigation parity and Header integration.
