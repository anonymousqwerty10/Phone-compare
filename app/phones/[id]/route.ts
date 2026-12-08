import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const BASE_URL = "https://phone-compare.anonymousqwerty10.workers.dev";
const CHUNK_SIZE = 10000;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const numericId = parseInt(id.replace(".xml", ""), 10);

  if (isNaN(numericId) || numericId < 0 || numericId > 20) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return new NextResponse("Missing env vars", { status: 500 });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: phones, error } = await supabase
    .from("phones")
    .select("slug")
    .order("slug", { ascending: true });

  if (error || !phones) {
    return new NextResponse("Database error", { status: 500 });
  }

  const startIndex = numericId * CHUNK_SIZE;
  const endIndex = startIndex + CHUNK_SIZE;

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];

  if (numericId === 0) {
    lines.push(
      `  <url><loc>${BASE_URL}</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`
    );
  }

  let currentIndex = 0;

  for (let i = 0; i < phones.length; i++) {
    const slugA = phones[i].slug;
    for (let j = i + 1; j < phones.length; j++) {
      if (currentIndex >= startIndex && currentIndex < endIndex) {
        lines.push(
          `  <url><loc>${BASE_URL}/${slugA}-vs-${phones[j].slug}</loc><changefreq>monthly</changefreq><priority>0.7</priority></url>`
        );
      }
      currentIndex++;
      if (currentIndex >= endIndex) break;
    }
    if (currentIndex >= endIndex) break;
  }

  lines.push("</urlset>");

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}

