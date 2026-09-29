import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
