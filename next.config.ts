import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false,
  async headers() {
    return [
      {
        source: "/:slug",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=2592000, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;