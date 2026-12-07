import type { MetadataRoute } from "next";

const BASE_URL = "https://phone-compare.anonymousqwerty10.workers.dev";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: [
      `${BASE_URL}/sitemap/0.xml`,
      `${BASE_URL}/sitemap/1.xml`,
      `${BASE_URL}/sitemap/2.xml`,
      `${BASE_URL}/sitemap/3.xml`,
      `${BASE_URL}/sitemap/4.xml`,
    ],
  };
}

