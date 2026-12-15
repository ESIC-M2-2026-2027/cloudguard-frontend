import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build autonome (server.js + deps minimales) pour l'image Docker de prod
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
