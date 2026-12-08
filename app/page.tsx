import { createClient } from '@supabase/supabase-js'
import { unstable_cache } from 'next/cache'
import Link from 'next/link'
import type { Metadata } from 'next'
import PhonePicker from './PhonePicker'
import { searchPhones, pairSlug, brandOf, type PhoneLite } from './search'

export const metadata: Metadata = {
  title: 'PhoneVersus – Compare Any Two Phones Side-by-Side',
  description:
    'Compare specs, battery, camera, display and performance for any two smartphones. Instant head-to-head verdicts for 2026 flagships and more.',
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// The whole phones table is tiny (~645 rows), so load it once, cache it for an hour,
// and run the fuzzy search in memory. Far more forgiving than SQL ILIKE and costs 1 query/hour.
const getAllPhones = unstable_cache(
  async (): Promise<PhoneLite[]> => {
    const { data } = await supabase
      .from('phones')
      .select('slug, display_name, rating, chipset')
      .order('rating', { ascending: false, nullsFirst: false })
      .limit(1000)
    return (data as PhoneLite[]) || []
  },
  ['all-phones-v1'],
  { revalidate: 3600 }
)

const FLAGSHIP_SLUGS = [
  'apple-iphone-17-pro-max',
  'samsung-galaxy-s26-ultra',
  'google-pixel-10-pro-xl',
  'apple-iphone-16-pro-max',
  'samsung-galaxy-s25-ultra',
  'oneplus-13',
]

const FEATURED_PAIRS: [string, string][] = [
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
]

const POPULAR_SEARCHES = ['iPhone 17', 'Galaxy S26', 'Pixel 10', 'OnePlus 13', 'Xiaomi 15', 'Nothing Phone']

function ScoreBar({ value, tone }: { value: number | null; tone: 'indigo' | 'rose' }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
      <div
        className={`h-full rounded-full ${tone === 'indigo' ? 'bg-indigo-500' : 'bg-rose-500'}`}
        style={{ width: `${v}%` }}
      />
    </div>
  )
}

function MatchupCard({ a, b }: { a: PhoneLite; b: PhoneLite }) {
  return (
    <Link
      href={`/compare/${pairSlug(a.slug, b.slug)}`}
      className="group bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 hover:shadow-lg transition-all flex flex-col gap-4"
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="min-w-0">
          <div className="font-extrabold text-sm text-slate-900 truncate group-hover:text-indigo-600">{a.display_name}</div>
          <div className="text-xs text-slate-400 mt-0.5 mb-2">{a.rating ?? '–'}/100</div>
          <ScoreBar value={a.rating} tone="indigo" />
        </div>
        <span className="text-[10px] font-black bg-slate-900 text-white w-8 h-8 rounded-full flex items-center justify-center">VS</span>
        <div className="min-w-0 text-right">
          <div className="font-extrabold text-sm text-slate-900 truncate group-hover:text-indigo-600">{b.display_name}</div>
          <div className="text-xs text-slate-400 mt-0.5 mb-2">{b.rating ?? '–'}/100</div>
          <ScoreBar value={b.rating} tone="rose" />
        </div>
      </div>
      <div className="text-xs flex justify-between border-t border-slate-100 pt-3 text-slate-500">
        <span className="truncate max-w-[60%]">{a.chipset}</span>
        <span className="text-indigo-600 font-bold">Full comparison →</span>
      </div>
    </Link>
  )
}

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const query = (q || '').trim().slice(0, 80)

  const allPhones = await getAllPhones()
  const bySlug = new Map(allPhones.map((p) => [p.slug, p]))
  const totalComparisons = (allPhones.length * (allPhones.length - 1)) / 2
  const flagships = FLAGSHIP_SLUGS.map((s) => bySlug.get(s)).filter(Boolean) as PhoneLite[]

  // ---- search ----
  let directMatch: [PhoneLite, PhoneLite] | null = null
  let matches: PhoneLite[] = []
  if (query) {
    // Supports "iphone 17 vs s26 ultra" style queries
    const sides = query.split(/\s+(?:vs\.?|versus|v)\s+/i)
    if (sides.length === 2) {
      const left = searchPhones(allPhones, sides[0], 1)[0]
      const right = searchPhones(allPhones, sides[1], 1)[0]
      if (left && right && left.slug !== right.slug) directMatch = [left, right]
    }
    matches = searchPhones(allPhones, query, 12)
  }

  const featured = FEATURED_PAIRS.map(([x, y]) => {
    const a = bySlug.get(x)
    const b = bySlug.get(y)
    return a && b ? ([a, b] as const) : null
  }).filter(Boolean) as (readonly [PhoneLite, PhoneLite])[]

  const brands = Array.from(
    allPhones.reduce((m, p) => m.set(brandOf(p.display_name), (m.get(brandOf(p.display_name)) || 0) + 1), new Map<string, number>())
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)

  const picker = allPhones.map(({ slug, display_name, rating }) => ({ slug, display_name, rating, chipset: null }))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'PhoneVersus',
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: '/?q={search_term_string}' },
      'query-input': 'required name=search_term_string',
    },
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white font-black text-sm shadow-md shadow-indigo-500/20">
              VS
            </div>
            <span className="font-extrabold text-xl tracking-tight">
              Phone<span className="text-indigo-600">Versus</span>
            </span>
          </Link>
          <span className="hidden sm:inline text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full">
            {totalComparisons.toLocaleString('en-GB')} Comparisons
          </span>
        </div>
      </header>

      <section className="bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 text-white pt-14 pb-20 sm:pt-20 sm:pb-28 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-indigo-300 bg-indigo-500/15 border border-indigo-400/20 px-3.5 py-1 rounded-full mb-4">
            2026 Smartphone Comparison Engine
          </span>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight mb-4">
            Compare Any Two Phones <span className="text-indigo-400">Side-by-Side.</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-300 mb-8 max-w-xl mx-auto">
            Instant head-to-head specs, battery, camera and display breakdowns with an automatic verdict.
          </p>

          <PhonePicker phones={picker} />

          <div className="mt-8 text-slate-400 text-xs font-bold uppercase tracking-widest mb-3">or search</div>
          <form action="/" method="GET" className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
            <input
              type="text"
              name="q"
              defaultValue={query}
              placeholder="e.g. s26 ultra, iphone17 pro, pixle 10, or “iphone 17 vs s26”"
              className="flex-1 px-5 py-4 rounded-2xl bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/40 shadow-lg"
            />
            <button
              type="submit"
              className="px-7 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold transition-colors shadow-lg shadow-indigo-600/30 cursor-pointer"
            >
              Search
            </button>
          </form>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {POPULAR_SEARCHES.map((s) => (
              <Link
                key={s}
                href={`/?q=${encodeURIComponent(s)}`}
                className="text-xs font-semibold px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 transition-colors"
              >
                {s}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 py-12 space-y-14">
        {query && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-extrabold">Results for &ldquo;{query}&rdquo;</h2>
              <Link href="/" className="text-sm font-bold text-indigo-600 hover:underline">
                Clear
              </Link>
            </div>

            {directMatch && (
              <div className="mb-8">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Your comparison</div>
                <div className="max-w-xl">
                  <MatchupCard a={directMatch[0]} b={directMatch[1]} />
                </div>
              </div>
            )}

            {matches.length > 0 ? (
              <>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  {matches.length} matching phone{matches.length > 1 ? 's' : ''} — pick a rival
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {matches.map((phone) => {
                    const rivals = flagships.filter((f) => f.slug !== phone.slug).slice(0, 3)
                    return (
                      <div key={phone.slug} className="bg-white p-5 rounded-2xl border border-slate-200">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-extrabold truncate">{phone.display_name}</div>
                            <div className="text-xs text-slate-500 truncate">{phone.chipset}</div>
                          </div>
                          <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg shrink-0">
                            {phone.rating ?? '–'}/100
                          </span>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                          {rivals.map((r) => (
                            <Link
                              key={r.slug}
                              href={`/compare/${pairSlug(phone.slug, r.slug)}`}
                              className="text-xs font-semibold px-3 py-1.5 rounded-full border border-slate-200 hover:border-indigo-500 hover:text-indigo-600 transition-colors"
                            >
                              vs {r.display_name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            ) : (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500">
                No phones found for &ldquo;{query}&rdquo;. Try just the model (&ldquo;S26&rdquo;, &ldquo;Pixel 10&rdquo;) or use the two selectors above.
              </div>
            )}
          </section>
        )}

        {/* Reserve space so ads (once approved) don't cause layout shift */}
        {/* <div className="min-h-[100px] flex items-center justify-center text-[10px] text-slate-300">Advertisement</div> */}

        <section>
          <h2 className="text-2xl font-extrabold mb-6">Trending 2026 Flagship Matchups</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featured.map(([a, b]) => (
              <MatchupCard key={a.slug + b.slug} a={a} b={b} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-extrabold mb-6">Browse by Brand</h2>
          <div className="flex flex-wrap gap-2.5">
            {brands.map(([brand, count]) => (
              <Link
                key={brand}
                href={`/?q=${encodeURIComponent(brand)}`}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-500 hover:text-indigo-600 font-bold text-sm transition-colors"
              >
                {brand} <span className="text-slate-400 font-medium">· {count}</span>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row justify-between gap-4 text-sm text-slate-500">
          <div>© {new Date().getFullYear()} PhoneVersus. Specs are for reference; check retailers for current details.</div>
          <nav className="flex gap-5 font-semibold">
            <Link href="/about" className="hover:text-indigo-600">About</Link>
            <Link href="/privacy-policy" className="hover:text-indigo-600">Privacy</Link>
            <Link href="/contact" className="hover:text-indigo-600">Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}

