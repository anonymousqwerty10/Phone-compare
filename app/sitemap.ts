import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { pairSlug } from "./search";

const BASE_URL = "https://phone-compare.anonymousqwerty10.workers.dev";
const CHUNK_SIZE = 45000;

export async function generateSitemaps() {
  return [{ id: 0 }, { id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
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

