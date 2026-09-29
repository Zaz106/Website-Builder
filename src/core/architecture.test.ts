import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

it("enforces domain and exported-runtime boundaries for alias and relative imports", () => {
  const root = path.resolve("src");
  const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : /\.tsx?$/.test(entry.name) && !entry.name.includes(".test.") ? [path.join(dir, entry.name)] : []);
  const violations: string[] = [];
  for (const file of walk(root)) {
    const relative = path.relative(root, file).replaceAll("\\", "/");
    const core = relative.startsWith("core/");
    const runtime = /^(blocks\/|renderer\/|core\/(theme|blocks)\/|core\/project\/(types|shared)\.ts)/.test(relative);
    if (!core && !runtime) continue;
    const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const inspect = (node: ts.Node) => {
      const specifier = (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) ? node.moduleSpecifier : undefined;
      if (specifier && ts.isStringLiteral(specifier)) {
        const name = specifier.text;
        const target = name.startsWith("@/") ? name.slice(2) : name.startsWith(".") ? path.relative(root, path.resolve(path.dirname(file), name)).replaceAll("\\", "/") : name;
        const forbidden = /^(editor|export|app)(\/|$)/.test(target) || (core && /^(renderer|blocks)(\/|$)/.test(target)) ||
          (runtime && /^(next|zod|zustand|immer)(\/|$)/.test(name)) ||
          (core && /^(react|react-dom|next|zustand|immer)(\/|$)/.test(name) && !(ts.isImportDeclaration(node) && node.importClause?.isTypeOnly));
        if (forbidden) violations.push(`${relative}: ${name}`);
      }
      ts.forEachChild(node, inspect);
    };
    inspect(source);
  }
  expect(violations).toEqual([]);
});
