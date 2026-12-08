import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

const BASE_URL = "https://phone-compare.anonymousqwerty10.workers.dev";
const CHUNK_SIZE = 10000; // Keeps each XML file under Cloudflare's 10ms CPU limit

export async function generateSitemaps() {
  // 207,690 pairs / 10,000 per file = 21 sitemap files (0 to 20)
  return Array.from({ length: 21 }, (_, id) => ({ id }));
}

export default async function sitemap({
  id,
}: {
  id: number | string;
}): Promise<MetadataRoute.Sitemap> {
  const numericId = Number(id) || 0;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return [];
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: phones, error } = await supabase
    .from("phones")
    .select("slug")
    .order("slug", { ascending: true });

  if (error || !phones || phones.length === 0) {
    return [];
  }

  const startIndex = numericId * CHUNK_SIZE;
  const endIndex = startIndex + CHUNK_SIZE;
  const urls: MetadataRoute.Sitemap = [];

  if (numericId === 0) {
    urls.push({
      url: BASE_URL,
      changeFrequency: "daily",
      priority: 1.0,
    });
  }

  let currentIndex = 0;

  for (let i = 0; i < phones.length; i++) {
    const slugA = phones[i].slug;
    for (let j = i + 1; j < phones.length; j++) {
      if (currentIndex >= startIndex && currentIndex < endIndex) {
        urls.push({
          url: `${BASE_URL}/${slugA}-vs-${phones[j].slug}`,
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

