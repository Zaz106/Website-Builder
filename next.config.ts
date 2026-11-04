import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the development badge from covering the workspace account control.
  devIndicators: false,
  // The exporter copies these source files into generated projects at request time.
  outputFileTracingIncludes: {
    "/api/export": [
      "./src/core/**/*",
      "./src/renderer/**/*",
      "./src/blocks/**/*",
      "./public/fonts/**/*",
    ],
  },
};

export default nextConfig;
