
import { createClient } from '@supabase/supabase-js'
import Link from 'next/link'


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const resolvedSearch = await searchParams;
  const query = resolvedSearch?.q?.trim() || '';

  // Fetch top flagship phones to pair against search results or show on homepage
  const { data: topPhones } = await supabase
    .from('phones')
    .select('slug, display_name, rating, chipset')
    .in('slug', [
      'apple-iphone-17-pro-max',
      'samsung-galaxy-s26-ultra',
      'google-pixel-10-pro-xl',
      'apple-iphone-16-pro-max',
      'samsung-galaxy-s25-ultra',
      'oneplus-13',
      'xiaomi-15-ultra',
      'samsung-galaxy-z-fold-7',
      'nothing-phone-3',
    ]);

  const flagships = topPhones || [];

  // Build search results dynamically from the 645 phones table
  let searchResults: any[] = [];
  if (query.length >= 2) {
    const { data: matchedPhones } = await supabase
      .from('phones')
      .select('slug, display_name, rating, chipset')
      .ilike('display_name', `%${query}%`)
      .limit(12);

    if (matchedPhones && matchedPhones.length > 0) {
      // Pair matched phones with each other and with top flagships
      const pool = [...matchedPhones, ...flagships];
      const seen = new Set<string>();

      for (const a of matchedPhones) {
        for (const b of pool) {
          if (a.slug === b.slug) continue;
          const slug = `${a.slug}-vs-${b.slug}`;
          const reverseSlug = `${b.slug}-vs-${a.slug}`;
          if (!seen.has(slug) && !seen.has(reverseSlug)) {
            seen.add(slug);
            searchResults.push({
              slug,
              a_display_name: a.display_name,
              b_display_name: b.display_name,
              a_rating: a.rating,
              b_rating: b.rating,
            });
          }
          if (searchResults.length >= 18) break;
        }
        if (searchResults.length >= 18) break;
      }
    }
  }

  // Curated high-traffic 2025/2026 flagship matchups for the homepage
  const featuredPairs = [
    ['apple-iphone-17-pro-max', 'samsung-galaxy-s26-ultra'],
    ['apple-iphone-17-pro', 'google-pixel-10-pro'],
    ['samsung-galaxy-s25-ultra', 'apple-iphone-16-pro-max'],
    ['oneplus-13', 'samsung-galaxy-s26-ultra'],
    ['xiaomi-15-ultra', 'samsung-galaxy-s26-ultra'],
    ['apple-iphone-17-air', 'samsung-galaxy-s26'],
    ['google-pixel-10-pro-xl', 'apple-iphone-17-pro-max'],
    ['nothing-phone-3', 'google-pixel-9a'],
    ['samsung-galaxy-z-fold-7', 'oneplus-open'],
    ['asus-rog-phone-9-pro', 'apple-iphone-17-pro-max'],
    ['vivo-x200-pro', 'xiaomi-15-ultra'],
    ['samsung-galaxy-a56-5g', 'apple-iphone-16e'],
  ];

  const neededSlugs = Array.from(new Set(featuredPairs.flat()));
  const { data: featuredPhonesData } = await supabase
    .from('phones')
    .select('slug, display_name, rating, chipset')
    .in('slug', neededSlugs);

  const phoneMap = new Map((featuredPhonesData || []).map((p) => [p.slug, p]));
  const featured = featuredPairs
    .map(([slugA, slugB]) => {
      const a = phoneMap.get(slugA);
      const b = phoneMap.get(slugB);
      if (!a || !b) return null;
      return {
        slug: `${a.slug}-vs-${b.slug}`,
        a_display_name: a.display_name,
        b_display_name: b.display_name,
        a_rating: a.rating,
        b_rating: b.rating,
        a_chipset: a.chipset,
      };
    })
    .filter(Boolean) as any[];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white font-black text-sm shadow-md shadow-indigo-500/20">
              VS
            </div>
            <span className="font-extrabold text-xl tracking-tight text-slate-900">
              Phone<span className="text-indigo-600">Versus</span>
            </span>
          </Link>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full">
            207,690 Comparisons
          </span>
        </div>
      </header>

      <section className="bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 text-white py-16 sm:py-24 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-indigo-300 bg-indigo-500/15 border border-indigo-400/20 px-3.5 py-1 rounded-full mb-4">
            2026 Smartphone Comparison Engine
          </span>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight mb-4">
            Compare Any Two Phones <span className="text-indigo-400">Side-by-Side.</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-300 mb-8 max-w-xl mx-auto">
            Instant head-to-head specs, battery benchmarks, camera sensor breakdowns, and automated verdicts across 207,690 matchups.
          </p>

          <form action="/" method="GET" className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
            <input
              type="text"
              name="q"
              defaultValue={query}
              placeholder="Search any phone (e.g., iPhone 17 Pro Max, S26 Ultra, Pixel 10)..."
              className="flex-1 px-5 py-4 rounded-2xl bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/40 shadow-lg"
            />
            <button
              type="submit"
              className="px-7 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold transition-colors shadow-lg shadow-indigo-600/30 cursor-pointer"
            >
              Compare
            </button>
          </form>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 py-12 space-y-12">
        {query && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-extrabold text-slate-900">
                Comparisons matching &ldquo;{query}&rdquo;
              </h2>
              <Link href="/" className="text-sm font-bold text-indigo-600 hover:underline">
                Clear search
              </Link>
            </div>

            {searchResults.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {searchResults.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/${item.slug}`}
                    className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 hover:shadow-md transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900 text-sm truncate">{item.a_display_name}</span>
                      <span className="text-[10px] font-black uppercase bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md shrink-0">
                        VS
                      </span>
                      <span className="font-extrabold text-slate-900 text-sm truncate text-right">{item.b_display_name}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 border-t border-slate-100 pt-2.5">
                      <span>Score: <strong className="text-indigo-600">{item.a_rating}/100</strong></span>
                      <span>Score: <strong className="text-rose-600">{item.b_rating}/100</strong></span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500">
                No phones found matching &ldquo;{query}&rdquo;. Try searching &ldquo;iPhone 17&rdquo;, &ldquo;S26&rdquo;, &ldquo;Pixel 10&rdquo;, or &ldquo;Xiaomi&rdquo;.
              </div>
            )}
          </section>
        )}

        <section>
          <h2 className="text-2xl font-extrabold text-slate-900 mb-6">Trending 2026 Flagship Matchups</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featured.map((item) => (
              <Link
                key={item.slug}
                href={`/${item.slug}`}
                className="group bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 hover:shadow-lg transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-2">
                    <span>SCORE {item.a_rating}</span>
                    <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">VS</span>
                    <span>SCORE {item.b_rating}</span>
                  </div>
                  <div className="font-extrabold text-base text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {item.a_display_name} vs {item.b_display_name}
                  </div>
                </div>
                <div className="text-xs text-slate-500 flex justify-between border-t border-slate-100 pt-3">
                  <span className="truncate max-w-[55%]">{item.a_chipset}</span>
                  <span className="text-indigo-600 font-bold">Full Specs →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}


