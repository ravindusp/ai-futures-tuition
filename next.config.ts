import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // used by the Dockerfile (Coolify tip); Vercel ignores it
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
