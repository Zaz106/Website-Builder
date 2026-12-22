![The Website Builder editor](.github/assets/banner.jpg)

# Website Builder

A visual website builder that runs in the browser. You put pages together from ready-made sections, style them, then export a real Next.js or React project you can keep working on.

**[Try the demo](https://website-builder-beta-inky.vercel.app)** (best on a desktop)

![Changing the style, layout and theme, then checking mobile](.github/assets/demo.webp)

## What it does

- **Build:** add, reorder, hide and duplicate sections, or click any element to edit just that.
- **Style:** six style kits, light and dark, with control over every colour, font and corner.
- **Check:** switch between mobile, tablet, laptop and desktop on the same canvas.
- **Export:** download a clean Next.js or React and Vite project. Both are built from scratch in CI to prove they work.
- **Stay safe:** full undo and redo, and work saves to your browser automatically.

## Built with

Next.js 16, React 19, TypeScript, Zustand, Immer and Zod.

It has 310 unit tests and 17 browser tests. CI runs them all on every push, along with lint, type checks and both export builds.

## Run it

```bash
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). AI content fill is optional and needs a free `GEMINI_API_KEY` in `.env.local`.

`npm run check` runs lint, type checks and unit tests. `npm run test:browser` runs the browser tests.

## Go deeper

[Architecture](docs/ARCHITECTURE.md) · [Blocks](docs/BLOCKS.md) · [Design contract](docs/DESIGN.md) · [Roadmap](docs/ROADMAP.md)
