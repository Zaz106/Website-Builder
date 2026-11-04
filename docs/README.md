# Documentation guide

Read implementation before extending it. The root README is the entry point; this directory
owns the contracts. Do not create competing root-level copies.

1. [ARCHITECTURE.md](ARCHITECTURE.md): boundaries, document, commands, persistence and rendering.
2. [DESIGN.md](DESIGN.md): website inheritance, bounded controls and inspector semantics.
3. [BLOCKS.md](BLOCKS.md): portable block authoring and compatibility.
4. [FLOW.md](FLOW.md): links, anchors, derived wiring and component behaviour/state.
5. [EXPORT.md](EXPORT.md): target output, assets, runtime and quality limits.
6. [EDITOR_DESIGN.md](EDITOR_DESIGN.md): implemented editor presentation; preserve it.
7. [ROADMAP.md](ROADMAP.md): the single queue for pending work and open decisions.

[CHECKPOINT.md](CHECKPOINT.md) records current verification and open work through Header v1.
The [1–5 October checkpoint history](archive/CHECKPOINT_2026-10-01_TO_05.md) preserves the archived reviews and workspace delivery evidence.
[HANDOVER.md](HANDOVER.md) is a continuation pointer, not a competing contract.
[WORKSPACE_REVISION.md](WORKSPACE_REVISION.md) is the delivery pointer for the completed local
revision. Its original brief and the pre-repair verification/roadmap are archived. The
[6 October delivery](archive/CHECKPOINT_DELIVERY_2026-10-06.md) records implemented scope and
checks; ROADMAP owns remaining work. Header v1 was excluded.

Use these labels wherever timing is ambiguous:

- **IMPLEMENTED**: present in source, with limitations and evidence stated.
- **DECIDED BUT NOT IMPLEMENTED**: agreed direction; work is queued in ROADMAP.
- **EXPLORATORY**: an option without an implementation decision.
- **LEGACY**: compatibility or history, not guidance for new components.

`archive/` preserves superseded plans, handovers and reviews. `legacy/` preserves the
original builder's documentation/source zip. Neither is an active task list. Superseded flat-editor and open-decision documents live only in the archive. Create ADRs when new decisions need
historical reasoning; do not invent retrospective debates.
