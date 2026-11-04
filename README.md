# Website Builder

A desktop visual website builder. Compose pages from pre-built blocks, edit content and design in
the inspector, preview, and export a real **Next.js** or **React + Vite** project.

![Earlier editor visual reference (before the workspace rail)](public/screenshots/default.png)

## Getting started

```bash
npm install
npm run dev        # http://127.0.0.1:4000 (editor) and /preview
```

Optional: AI site editing and content fill need a free Gemini API key in `.env.local`:

```
GEMINI_API_KEY=your-key
```

## Scripts

| Command                | What it does                       |
| ---------------------- | ---------------------------------- |
| `npm run dev`          | Development server                 |
| `npm run build`        | Production build                   |
| `npm run check`        | Lint + typecheck + tests           |
| `npm test`             | Vitest once (`npm run test:watch`) |
| `npm run test:browser` | Playwright editor workflows        |
| `npm run test:exports` | Build representative exports       |
| `npm run format`       | Prettier                           |

## Using the editor

- **Left rail** — Site, Layers (expand semantic elements, reorder and hide/show), Styles, Insert and media Library. The account menu is a local-workspace placeholder.
- **Canvas** — click a section or one of its declared elements directly, to edit only that target. Scroll
  to pan, Ctrl + scroll to zoom, Space + drag to pan. The bottom toolbar switches among mobile,
  tablet, laptop and desktop widths.
- **Right panel** — focused Content and Design for the selected section or element, page settings
  for a page, or a selection hint. Global styles live in the central Brand guide.
- **Header** — Brief, Canvas, Flow and AI; icon actions for site settings, Share and Preview, plus Export. Brief and sharing clearly label their unfinished services. Rename the project in the left panel heading.
- Shortcuts: Ctrl+Z / Ctrl+Shift+Z undo/redo, Ctrl+D duplicate, Delete remove, Alt+↑/↓ move,
  Ctrl +/−/0 zoom, Esc deselect.

Double-click explicitly bound text or link labels to edit them on the canvas; Save commits and Escape cancels. The zoom percentage opens presets. Personal notes are local to this browser and excluded from site history/export.

Projects save automatically to IndexedDB through a serial save queue. The project chevron
provides local New/Open/Duplicate/Delete, Save and explicit Version History. Styles opens the
Brand guide; Site settings opens its own workspace. Canvas displays all pages. Library retains
unused uploads and supports images, bounded download files and YouTube links.

## Documentation

Start with [the documentation guide](docs/README.md). The [current checkpoint](docs/CHECKPOINT.md)
records the source audit, known gaps and validation evidence; the [handover](docs/HANDOVER.md)
is a short entry point for continuing work.

- [Architecture](docs/ARCHITECTURE.md) — document, commands, boundaries and rendering.
- [Blocks](docs/BLOCKS.md) — authoring and compatibility rules.
- [Design contract](docs/DESIGN.md) — current styling and inspector behavior.
- [Flow](docs/FLOW.md) — links, navigation, derived wiring and intrinsic behaviour.
- [Export](docs/EXPORT.md) — output targets, runtime, assets and quality limits.
- [Editor presentation](docs/EDITOR_DESIGN.md) — the implemented UI direction; preserve it.
- [Roadmap](docs/ROADMAP.md) — the single queue for pending work and unresolved decisions.

Historical proposals live in `docs/archive/`; original builder materials remain in `docs/legacy/`.
