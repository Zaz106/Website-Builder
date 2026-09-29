import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // Blocks, renderer and core are copied verbatim into exported projects,
    // so they must never depend on the editor or on Next.js-only modules.
    files: [
      "src/blocks/**",
      "src/renderer/**",
      "src/core/theme/**",
      "src/core/blocks/**",
      "src/core/project/types.ts",
      "src/core/project/shared.ts",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/editor/*", "@/export/*", "@/ai/*"],
              message: "Site code must not import editor code.",
            },
            {
              group: ["next", "next/*"],
              message: "Site code must stay framework-neutral (it is exported to Vite too).",
            },
            {
              group: ["zod", "zustand", "immer"],
              message: "Site code must not depend on editor-only libraries.",
            },
          ],
        },
      ],
      // Exported blocks intentionally use portable HTML images, not next/image.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".tmp/**"]),
]);

export default eslintConfig;
