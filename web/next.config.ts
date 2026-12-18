import type { NextConfig } from "next";

// ponytail: Cache Components off. Pages read per-user state in the browser (and "now" for deadlines),
// so prerendering them buys nothing yet. Turn it back on with the server-side data layer.
const nextConfig: NextConfig = {
  // The landing's paintings and 3D models stay in the browser cache, so a return visit loads nothing again.
  // ponytail: a week, not "immutable", since the file names carry no hash; rename a file to push a change sooner.
  async headers() {
    return [
      {
        source: "/:dir(landing|models)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
  experimental: {
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
};

export default nextConfig;
