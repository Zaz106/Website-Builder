# Website Builder

A desktop visual website builder. Compose pages from pre-built blocks, edit content and design in
the inspector, preview, and export a real **Next.js** or **React + Vite** project.

![Website Builder editor](public/screenshots/default.png)

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000 (editor) and /preview
```

Optional: AI content fill needs a free Gemini API key in `.env.local`:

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

- **Left panel** — Pages, Layers (drag to reorder, hide, rename) and Add (block library).
- **Canvas** — click a section or one of its declared elements directly, to edit only that target. Scroll
  to pan, Ctrl + scroll to zoom, Space + drag to pan. The bottom toolbar switches among mobile,
  tablet, laptop and desktop widths.
- **Right panel** — focused Content and Design for the selected section or element, page settings
  for a page, or site-wide theme when nothing is selected.
- **Header** — Canvas/Flow, AI, Preview and Export. Rename the project in the left panel heading.
- Shortcuts: Ctrl+Z / Ctrl+Shift+Z undo/redo, Ctrl+D duplicate, Delete remove, Alt+↑/↓ move,
  Ctrl +/−/0 zoom, Esc deselect.

Projects save automatically to IndexedDB through a serial save queue.

## Documentation

Start with [the handover](docs/HANDOVER.md) when opening a new chat. The [documentation guide](docs/README.md) identifies current references and archived history.

- [Architecture](docs/ARCHITECTURE.md) — document, commands, boundaries, rendering and export.
- [Blocks](docs/BLOCKS.md) — authoring and compatibility rules.
- [Design contract](docs/DESIGN.md) — current styling and inspector behavior.
- [Roadmap](docs/ROADMAP.md) — next work and parked directions.
- [Flat editor plan](docs/FLAT_EDITOR_PLAN.md) — staged redesign, not yet implemented.
- [Open decisions](docs/OPEN_DESIGN_DECISIONS.md) — unresolved responsive/link/image sizing.

Historical proposals live in `docs/archive/`; original builder materials remain in `docs/legacy/`.
