import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { pairSlug } from "./search";

const BASE_URL = "https://phone-compare.anonymousqwerty10.workers.dev";
const CHUNK_SIZE = 45000; // Google's limit is 50,000 URLs per sitemap file

export async function generateSitemaps() {
  // 207,690 unique pairs split across 5 sitemap files (0 to 4)
  return [{ id: 0 }, { id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
}

export default async function sitemap({
  id,
}: {
  id: number;
}): Promise<MetadataRoute.Sitemap> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data: phones, error } = await supabase
    .from("phones")
    .select("slug")
    .order("slug", { ascending: true });

  if (error || !phones) {
    return [];
  }

  const startIndex = id * CHUNK_SIZE;
  const endIndex = startIndex + CHUNK_SIZE;
  const urls: MetadataRoute.Sitemap = [];

  if (id === 0) {
    urls.push({
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    });
  }

  let currentIndex = 0;

  for (let i = 0; i < phones.length; i++) {
    for (let j = i + 1; j < phones.length; j++) {
      if (currentIndex >= startIndex && currentIndex < endIndex) {
        urls.push({
          url: `${BASE_URL}/${pairSlug(phones[i].slug, phones[j].slug)}`,
          changeFrequency: "monthly",
          priority: 0.7,
        });
      }
      currentIndex++;
      if (currentIndex >= endIndex) break;
    }
    if (currentIndex >= endIndex) break;
  }

  return urls;
}

