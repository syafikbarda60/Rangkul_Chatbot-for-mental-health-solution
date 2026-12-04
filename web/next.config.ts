import type { NextConfig } from "next";

// ponytail: Cache Components off. Pages read per-user state in the browser (and "now" for deadlines),
// so prerendering them buys nothing yet. Turn it back on with the server-side data layer.
const nextConfig: NextConfig = {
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
