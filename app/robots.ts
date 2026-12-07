import type { MetadataRoute } from "next";

const BASE_URL = "https://phone-compare.anonymousqwerty10.workers.dev";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: Array.from({ length: 21 }, (_, i) => `${BASE_URL}/sitemap/${i}.xml`),
  };
}

