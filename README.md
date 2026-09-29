# Luxe Web Builder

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
- **Canvas** — click a section, then one of its declared elements, to edit only that target. Scroll
  to pan, Ctrl + scroll to zoom, Space + drag to pan. The bottom toolbar switches among mobile,
  tablet, laptop and desktop widths.
- **Right panel** — focused Content and Design for the selected section or element, page settings
  for a page, or site-wide theme when nothing is selected.
- **Header** — rename, undo/redo, AI Fill, Preview and Export.
- Shortcuts: Ctrl+Z / Ctrl+Shift+Z undo/redo, Ctrl+D duplicate, Delete remove, Alt+↑/↓ move,
  Ctrl +/−/0 zoom, Esc deselect.

Projects save automatically to IndexedDB through a serial save queue.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — how the pieces fit together.
- [Blocks](docs/BLOCKS.md) — adding, porting and replacing section components.
- [Roadmap](docs/ROADMAP.md) — what's next.
- [Flat editor plan](docs/FLAT_EDITOR_PLAN.md) — the next staged redesign, intentionally not yet implemented.
- [Open design decisions](docs/OPEN_DESIGN_DECISIONS.md) — responsive sizing, links and image controls to resolve deliberately.
- `docs/legacy/` — docs and source archive of the original builder.
