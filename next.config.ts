import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // used by the Dockerfile (Lab Hub hosting on Coolify)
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
