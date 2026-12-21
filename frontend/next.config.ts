import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

  // Proxy all /api/* requests to the Render backend server-side.
  // This makes the backend same-origin from the browser's perspective:
  //  - Cookies set by Render are stored under the Vercel domain (vercel.app)
  //  - The Edge proxy (src/proxy.ts) can read the session cookie immediately
  //  - SameSite=Lax works; no CORS headers needed from the frontend
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL;
    if (!backendUrl) return [];
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
