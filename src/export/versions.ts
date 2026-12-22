/**
 * Dependency versions written into exported projects. Keep React, Next and TypeScript in step
 * with this repo's package.json (a test enforces it) so exports run exactly what the editor ran.
 */
export const EXPORT_VERSIONS = {
  react: "19.2.8",
  "react-dom": "19.2.8",
  next: "16.5.3",
  typescript: "^5",
  "@types/react": "^19",
  "@types/react-dom": "^19",
  "@types/node": "^22",
  vite: "^8.3.1",
  "@vitejs/plugin-react": "^6.1.1",
} as const;
