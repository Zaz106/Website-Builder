import type { ProjectDocument } from "@/core/project/types";
import { googleFontsHref } from "@/core/theme";
import { EXPORT_VERSIONS as V } from "./versions";

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

function packageName(project: ProjectDocument) {
  return (
    project.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "site"
  );
}

const SHARED_TSCONFIG = {
  target: "ES2020",
  lib: ["dom", "dom.iterable", "esnext"],
  skipLibCheck: true,
  strict: true,
  noEmit: true,
  esModuleInterop: true,
  module: "esnext",
  moduleResolution: "bundler",
  resolveJsonModule: true,
  isolatedModules: true,
  jsx: "react-jsx",
  paths: { "@/*": ["./src/*"] },
};

const GITIGNORE = `node_modules
.next
dist
out
*.tsbuildinfo
.env*.local
.vercel
`;

/** The typed project document shared by both targets. */
const SITE_TS = `import type { PageDocument, ProjectDocument } from "@/core/project/types";
import data from "./project.json";

export const site = data as unknown as ProjectDocument;

export const pagePath = (page: Pick<PageDocument, "slug">) => (page.slug ? \`/\${page.slug}\` : "/");

export const findPageByPath = (path: string) =>
  site.pages.find((p) => pagePath(p) === (path.replace(/\\/+$/, "") || "/"));
`;

function readme(project: ProjectDocument, target: "next" | "vite") {
  const deploy =
    target === "next"
      ? "Deploy to Vercel with `vercel` or by importing the repo at vercel.com/new. No configuration needed."
      : "Run `npm run build` and host the `dist` folder anywhere. `vercel.json` routes every page to `index.html`; on other hosts add an equivalent single-page-app rewrite.";
  return `# ${project.name}

Exported from Luxe Web Builder (${target === "next" ? "Next.js App Router" : "React + Vite"}).

\`\`\`bash
npm install
npm run dev
\`\`\`

${deploy}

## What's inside

- \`src/project.json\`: the site's content and theme. Edit it directly or re-export from the builder.
- \`src/blocks/\`: the section components used by this site, one folder per block.
- \`src/renderer/\`: turns \`project.json\` into pages. The builder uses the same code.
- \`src/core/\`: theme tokens and block contracts.
`;
}

//  Next.js

export function nextFiles(project: ProjectDocument, fonts: string[]): Record<string, string> {
  const fontsHref = googleFontsHref(fonts, project.theme.brand?.fontWeights);
  return {
    "package.json": json({
      name: packageName(project),
      version: "0.1.0",
      private: true,
      scripts: { dev: "next dev", build: "next build", start: "next start" },
      dependencies: { next: V.next, react: V.react, "react-dom": V["react-dom"] },
      devDependencies: {
        typescript: V.typescript,
        "@types/node": V["@types/node"],
        "@types/react": V["@types/react"],
        "@types/react-dom": V["@types/react-dom"],
      },
    }),
    "tsconfig.json": json({
      compilerOptions: {
        ...SHARED_TSCONFIG,
        allowJs: true,
        incremental: true,
        plugins: [{ name: "next" }],
      },
      include: [
        "next-env.d.ts",
        "**/*.ts",
        "**/*.tsx",
        ".next/types/**/*.ts",
        ".next/dev/types/**/*.ts",
      ],
      exclude: ["node_modules"],
    }),
    "next.config.ts": `import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default nextConfig;
`,
    ".gitignore": GITIGNORE,
    "README.md": readme(project, "next"),
    "src/site.ts": SITE_TS,
    "src/app/globals.css": `@import "../renderer/site-base.css";
@import "../fonts.css";
`,
    "src/app/layout.tsx": `import type { ReactNode } from "react";
import "./globals.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
${
  fontsHref
    ? `        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="${fontsHref}" />
`
    : ""
}      </head>
      <body>{children}</body>
    </html>
  );
}
`,
    "src/app/page.tsx": `import type { Metadata } from "next";
import { registry } from "@/blocks/registry";
import { PageRenderer } from "@/renderer";
import { findPageByPath, site } from "@/site";

const page = findPageByPath("/")!;

export const metadata: Metadata = {
  title: page.seo.title || page.name,
  description: page.seo.description || undefined,
};

export default function Home() {
  return <PageRenderer page={page} theme={site.theme} registry={registry} assets={site.assets} />;
}
`,
    "src/app/[slug]/page.tsx": `import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { registry } from "@/blocks/registry";
import { PageRenderer } from "@/renderer";
import { findPageByPath, site } from "@/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return site.pages.filter((p) => p.slug).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = findPageByPath(\`/\${(await params).slug}\`);
  return page ? { title: page.seo.title || page.name, description: page.seo.description || undefined } : {};
}

export default async function Page({ params }: Props) {
  const page = findPageByPath(\`/\${(await params).slug}\`);
  if (!page) notFound();
  return <PageRenderer page={page} theme={site.theme} registry={registry} assets={site.assets} />;
}
`,
  };
}

//  React + Vite

export function viteFiles(project: ProjectDocument, fonts: string[]): Record<string, string> {
  const fontsHref = googleFontsHref(fonts, project.theme.brand?.fontWeights);
  const home = project.pages.find((p) => p.slug === "") ?? project.pages[0];
  return {
    "package.json": json({
      name: packageName(project),
      version: "0.1.0",
      private: true,
      type: "module",
      scripts: { dev: "vite", build: "tsc --noEmit && vite build", preview: "vite preview" },
      dependencies: { react: V.react, "react-dom": V["react-dom"] },
      devDependencies: {
        typescript: V.typescript,
        vite: V.vite,
        "@vitejs/plugin-react": V["@vitejs/plugin-react"],
        "@types/node": V["@types/node"],
        "@types/react": V["@types/react"],
        "@types/react-dom": V["@types/react-dom"],
      },
    }),
    "tsconfig.json": json({
      compilerOptions: { ...SHARED_TSCONFIG, types: ["vite/client"] },
      include: ["src"],
    }),
    "vite.config.ts": `import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        // Blocks are shared with Next.js and may carry a harmless "use client" directive.
        if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
        warn(warning);
      },
    },
  },
});
`,
    "vercel.json": json({ rewrites: [{ source: "/(.*)", destination: "/index.html" }] }),
    ".gitignore": GITIGNORE,
    "README.md": readme(project, "vite"),
    "index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(home.seo.title || home.name)}</title>
${
  fontsHref
    ? `    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="${fontsHref}" />
`
    : ""
}  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
    "src/site.ts": SITE_TS,
    "src/main.tsx": `import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { registry } from "@/blocks/registry";
import { PageRenderer } from "@/renderer";
import { findPageByPath, site } from "@/site";
import "./renderer/site-base.css";
import "./fonts.css";

const home = findPageByPath("/")!;

function App() {
  const [path, setPath] = useState(window.location.pathname + window.location.hash);
  const page = findPageByPath(path.split("#")[0]) ?? home;

  useEffect(() => {
    let hash = window.location.hash.slice(1);
    try { hash = decodeURIComponent(hash); } catch { /* Invalid hash: no target. */ }
    const frame = requestAnimationFrame(() => {
      if (hash) document.getElementById(hash)?.scrollIntoView();
      else window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [path]);

  useEffect(() => {
    document.title = page.seo.title || page.name;
    const description = document.querySelector('meta[name="description"]') ?? document.head.appendChild(Object.assign(document.createElement("meta"), { name: "description" }));
    description.setAttribute("content", page.seo.description);
  }, [page]);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname + window.location.hash);
    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement).closest("a");
      const href = anchor?.getAttribute("href");
      if (!anchor || !href || anchor.target || anchor.hasAttribute("download") || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin || !findPageByPath(url.pathname)) return;
      e.preventDefault();
      window.history.pushState(null, "", href);
      setPath(url.pathname + url.hash);
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onPop);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onPop);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return <PageRenderer page={page} theme={site.theme} registry={registry} assets={site.assets} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`,
  };
}

function escapeHtml(text: string) {
  return text.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  );
}
