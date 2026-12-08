import { createClient } from '@supabase/supabase-js'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { pairSlug } from '../../search'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

function getAmazonUrl(phoneName: string): string {
  const tag = process.env.NEXT_PUBLIC_AMAZON_TAG || 'phoneversus-21'
  const query = encodeURIComponent(`${phoneName} unlocked smartphone`)
  return `https://www.amazon.co.uk/s?k=${query}&tag=${tag}`
}

async function getMatchupFromSlug(slug: string) {
  const parts = slug.split('-vs-');
  if (parts.length !== 2) return null;
  const [slugA, slugB] = parts;

  const { data: phones } = await supabase
    .from('phones')
    .select('*')
    .in('slug', [slugA, slugB]);

  if (!phones || phones.length < 2) return null;
  const phoneA = phones.find((p) => p.slug === slugA);
  const phoneB = phones.find((p) => p.slug === slugB);
  if (!phoneA || !phoneB) return null;

  const combined: Record<string, any> = { slug };
  Object.keys(phoneA).forEach((key) => {
    if (key !== 'slug') {
      combined[`a_${key}`] = phoneA[key];
      combined[`b_${key}`] = phoneB[key];
    }
  });
  return combined;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const data = await getMatchupFromSlug(resolvedParams.slug);

  if (!data) return { title: 'Comparison Not Found' };

  return {
    title: `${data.a_display_name} vs ${data.b_display_name}: Specs, Pros & Verdict`,
    description: `Side-by-side comparison of ${data.a_display_name} vs ${data.b_display_name}. Compare battery life, camera megapixels, RAM, chipset, and UK prices.`
  }
}

function parseNum(val: any): number | null {
  if (val === null || val === undefined || val === 'Not specified') return null;
  const num = parseFloat(String(val).replace(/[^0-9.]/g, ''));
  return isNaN(num) ? null : num;
}

function generateReasons(m: any) {
  const reasonsA: string[] = [];
  const reasonsB: string[] = [];

  const checkDiff = (key: string, unit: string, label: string) => {
    const a = parseNum(m[`a_${key}`]);
    const b = parseNum(m[`b_${key}`]);
    if (a !== null && b !== null && a !== b) {
      const diff = Math.round((Math.abs(a - b) + Number.EPSILON) * 100) / 100;
      if (a > b) reasonsA.push(`Has ${diff}${unit} more ${label} (${a}${unit} vs ${b}${unit})`);
      if (b > a) reasonsB.push(`Has ${diff}${unit} more ${label} (${b}${unit} vs ${a}${unit})`);
    }
  };

  checkDiff('ram_gb', 'GB', 'RAM memory');
  checkDiff('battery_mah', ' mAh', 'battery capacity');
  checkDiff('fast_charge_w', 'W', 'fast charging power');
  checkDiff('refresh_rate_hz', 'Hz', 'screen refresh rate');
  checkDiff('rear_camera_max_mp', 'MP', 'main camera resolution');
  checkDiff('front_camera_mp', 'MP', 'selfie camera resolution');
  checkDiff('clock_ghz', ' GHz', 'processor clock speed');
  checkDiff('screen_size_in', '"', 'screen size');

  if (String(m.a_NFC) === 'True' && String(m.b_NFC) !== 'True') reasonsA.push('Supports NFC for contactless payments');
  if (String(m.b_NFC) === 'True' && String(m.a_NFC) !== 'True') reasonsB.push('Supports NFC for contactless payments');

  if (String(m.a_memory_card_supported) === 'True' && String(m.b_memory_card_supported) !== 'True') {
    reasonsA.push('Includes a microSD slot for expandable storage');
  }
  if (String(m.b_memory_card_supported) === 'True' && String(m.a_memory_card_supported) !== 'True') {
    reasonsB.push('Includes a microSD slot for expandable storage');
  }

  return { reasonsA, reasonsB };
}

export default async function ComparisonPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const matchup = await getMatchupFromSlug(resolvedParams.slug);
  if (!matchup) return notFound();

  const [slugA, slugB] = resolvedParams.slug.split('-vs-');
  const { data: otherPhones } = await supabase
    .from('phones')
    .select('slug, display_name')
    .neq('slug', slugA)
    .neq('slug', slugB)
    .limit(6);

  const related = (otherPhones || []).map((p) => ({
    slug: pairSlug(slugA, p.slug),
    a_display_name: matchup.a_display_name,
    b_display_name: p.display_name,
  }));

  const ratingA = parseNum(matchup.a_rating) ?? 78;
  const ratingB = parseNum(matchup.b_rating) ?? 78;
  const { reasonsA, reasonsB } = generateReasons(matchup);

  const batA = parseNum(matchup.a_battery_mah);
  const batB = parseNum(matchup.b_battery_mah);
  const camA = parseNum(matchup.a_rear_camera_max_mp);
  const camB = parseNum(matchup.b_rear_camera_max_mp);

  const winnerName = ratingA >= ratingB ? matchup.a_display_name : matchup.b_display_name;
  const runnerUpName = ratingA >= ratingB ? matchup.b_display_name : matchup.a_display_name;
  const winnerScore = Math.max(ratingA, ratingB);
  const runnerUpScore = Math.min(ratingA, ratingB);

  const faqs = [
    {
      q: `Which is better overall, the ${matchup.a_display_name} or the ${matchup.b_display_name}?`,
      a:
        ratingA === ratingB
          ? `Both the ${matchup.a_display_name} and ${matchup.b_display_name} tie with an overall specification score of ${ratingA}/100. Your choice comes down to whether you prefer ${matchup.a_chipset || 'the first device'} or ${matchup.b_chipset || 'the second device'}.`
          : `Based on technical hardware specifications, the ${winnerName} edges ahead with an overall score of ${winnerScore}/100 compared to ${runnerUpScore}/100 for the ${runnerUpName}.`,
    },
    {
      q: `Does the ${matchup.a_display_name} or ${matchup.b_display_name} have better battery life?`,
      a:
        batA && batB
          ? batA === batB
            ? `Both phones pack an identical ${batA} mAh battery capacity.`
            : `The ${batA > batB ? matchup.a_display_name : matchup.b_display_name} has a larger battery at ${Math.max(batA, batB)} mAh compared to ${Math.min(batA, batB)} mAh on the ${batA > batB ? matchup.b_display_name : matchup.a_display_name}.`
          : `Check the battery table above for detailed capacity and fast-charging wattage differences between the ${matchup.a_display_name} and ${matchup.b_display_name}.`,
    },
    {
      q: `Which phone has the higher resolution main camera?`,
      a:
        camA && camB
          ? camA === camB
            ? `Both devices feature a ${camA} MP primary rear camera sensor.`
            : `The ${camA > camB ? matchup.a_display_name : matchup.b_display_name} leads in main sensor resolution with a ${Math.max(camA, camB)} MP primary camera versus ${Math.min(camA, camB)} MP on the ${camA > camB ? matchup.b_display_name : matchup.a_display_name}.`
          : `Compare the full rear and front camera specifications in our Camera System breakdown above.`,
    },
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  const visualBars = [
    { label: 'Overall Rating', key: 'rating', unit: '/ 100' },
    { label: 'RAM Memory', key: 'ram_gb', unit: ' GB' },
    { label: 'Battery Capacity', key: 'battery_mah', unit: ' mAh' },
    { label: 'Fast Charging Speed', key: 'fast_charge_w', unit: 'W' },
    { label: 'Display Refresh Rate', key: 'refresh_rate_hz', unit: ' Hz' },
    { label: 'Main Camera Sensor', key: 'rear_camera_max_mp', unit: ' MP' },
  ];

  const sections = [
    {
      title: 'Display & Design',
      icon: '📱',
      rows: [
        { label: 'Screen Size', key: 'screen_size_in', suffix: ' inches', numeric: true },
        { label: 'Panel Technology', key: 'display_type', suffix: '', numeric: false },
        { label: 'Resolution', key: 'resolution', suffix: ' px', numeric: false },
        { label: 'Refresh Rate', key: 'refresh_rate_hz', suffix: ' Hz', numeric: true },
      ],
    },
    {
      title: 'Performance & Hardware',
      icon: '⚡',
      rows: [
        { label: 'Chipset / SoC', key: 'chipset', suffix: '', numeric: false },
        { label: 'CPU Architecture', key: 'core_type', suffix: '', numeric: false },
        { label: 'Max Clock Speed', key: 'clock_ghz', suffix: ' GHz', numeric: true },
        { label: 'RAM', key: 'ram_gb', suffix: ' GB', numeric: true },
        { label: 'Operating System', key: 'os', suffix: '', numeric: false },
      ],
    },
    {
      title: 'Battery & Charging',
      icon: '🔋',
      rows: [
        { label: 'Battery Size', key: 'battery_mah', suffix: ' mAh', numeric: true },
        { label: 'Fast Charging', key: 'fast_charge_w', suffix: 'W', numeric: true },
      ],
    },
    {
      title: 'Camera System',
      icon: '📸',
      rows: [
        { label: 'Primary Camera', key: 'rear_camera_max_mp', suffix: ' MP', numeric: true },
        { label: 'Rear Lenses', key: 'rear_camera_mp_list', suffix: '', numeric: false },
        { label: 'Rear Camera Count', key: 'rear_camera_count', suffix: ' Lenses', numeric: true },
        { label: 'Front Selfie Camera', key: 'front_camera_mp', suffix: ' MP', numeric: true },
      ],
    },
    {
      title: 'Connectivity & Features',
      icon: '📡',
      rows: [
        { label: 'Network Support', key: 'network_type', suffix: '', numeric: false },
        { label: 'SIM Configuration', key: 'sim_type', suffix: '', numeric: false },
        { label: 'NFC Payment Support', key: 'NFC', suffix: '', numeric: false },
        { label: 'VoLTE', key: 'VoLTE', suffix: '', numeric: false },
        { label: 'IR Blaster', key: 'ir_blaster', suffix: '', numeric: false },
        { label: 'SD Card Slot', key: 'memory_card_supported', suffix: '', numeric: false },
      ],
    },
  ];

  const formatCell = (val: any, suffix: string) => {
    if (val === null || val === undefined || val === 'Not specified') return '—';
    if (String(val) === 'True') return 'Yes';
    if (String(val) === 'False') return 'No';
    return `${val}${suffix}`;
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div
              style={{ background: 'linear-gradient(135deg, #4f46e5, #2563eb)' }}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-md shadow-indigo-500/20"
            >
              VS
            </div>
            <span className="font-extrabold text-xl tracking-tight text-slate-900">
              Phone<span className="text-indigo-600">Versus</span>
            </span>
          </Link>
          <Link
            href="/"
            className="text-sm font-semibold text-slate-600 hover:text-indigo-600 bg-slate-100 hover:bg-indigo-50 px-4 py-2 rounded-full transition-colors"
          >
            🔍 Search Phones
          </Link>
        </div>
      </header>

      <div
        style={{ background: 'linear-gradient(180deg, #0f172a 0%, #0f172a 55%, #1e1b4b 100%)' }}
        className="text-white pt-10 pb-16 px-4 border-b border-slate-800"
      >
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-300 bg-indigo-500/15 border border-indigo-400/20 px-3.5 py-1 rounded-full mb-4">
              ⚡ In-Depth Spec Comparison
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
              {matchup.a_display_name}
              <span className="inline-block mx-3 text-lg sm:text-2xl font-extrabold bg-indigo-600 text-white px-3 py-1 rounded-xl align-middle shadow-lg shadow-indigo-600/30">
                VS
              </span>
              {matchup.b_display_name}
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
              {ratingA >= ratingB && (
                <div className="absolute top-3 right-3 bg-emerald-500 text-slate-950 text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full">
                  ★ Top Rated
                </div>
              )}
              <div className="flex items-center gap-6">
                <div
                  style={{ background: 'linear-gradient(180deg, #6366f1, #1d4ed8)' }}
                  className="w-20 h-36 rounded-2xl p-1 shadow-xl shrink-0 flex flex-col justify-between border border-white/20"
                >
                  <div className="w-6 h-1 bg-black/40 rounded-full mx-auto mt-1" />
                  <div className="text-center px-1">
                    <div className="text-[11px] font-black text-white/90">{matchup.a_screen_size_in}&quot;</div>
                    <div className="text-[9px] text-white/70 truncate">{matchup.a_refresh_rate_hz}Hz</div>
                  </div>
                  <div className="w-8 h-1 bg-white/40 rounded-full mx-auto mb-1" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-1">Contender 1</div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white truncate">{matchup.a_display_name}</h2>
                  <p className="text-sm text-slate-300 mt-1 truncate">{matchup.a_chipset}</p>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="bg-indigo-500/20 border border-indigo-400/30 rounded-xl px-3 py-1.5">
                      <span className="text-2xl font-black text-indigo-300">{ratingA}</span>
                      <span className="text-xs text-slate-400 ml-1">/100</span>
                    </div>
                    <div className="text-xs text-slate-300">
                      <div><strong>{matchup.a_ram_gb} GB</strong> RAM</div>
                      <div><strong>{matchup.a_battery_mah}</strong> mAh</div>
                    </div>
                  </div>
                </div>
              </div>

              <a
                href={getAmazonUrl(matchup.a_display_name)}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm py-3 px-4 rounded-2xl shadow-md transition-colors"
              >
                <span>🛒 Check {matchup.a_display_name} Price on Amazon</span>
                <span>↗</span>
              </a>
            </div>

            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
              {ratingB > ratingA && (
                <div className="absolute top-3 right-3 bg-emerald-500 text-slate-950 text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full">
                  ★ Top Rated
                </div>
              )}
              <div className="flex items-center gap-6">
                <div
                  style={{ background: 'linear-gradient(180deg, #f43f5e, #ea580c)' }}
                  className="w-20 h-36 rounded-2xl p-1 shadow-xl shrink-0 flex flex-col justify-between border border-white/20"
                >
                  <div className="w-6 h-1 bg-black/40 rounded-full mx-auto mt-1" />
                  <div className="text-center px-1">
                    <div className="text-[11px] font-black text-white/90">{matchup.b_screen_size_in}&quot;</div>
                    <div className="text-[9px] text-white/70 truncate">{matchup.b_refresh_rate_hz}Hz</div>
                  </div>
                  <div className="w-8 h-1 bg-white/40 rounded-full mx-auto mb-1" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-400 mb-1">Contender 2</div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white truncate">{matchup.b_display_name}</h2>
                  <p className="text-sm text-slate-300 mt-1 truncate">{matchup.b_chipset}</p>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="bg-rose-500/20 border border-rose-400/30 rounded-xl px-3 py-1.5">
                      <span className="text-2xl font-black text-rose-300">{ratingB}</span>
                      <span className="text-xs text-slate-400 ml-1">/100</span>
                    </div>
                    <div className="text-xs text-slate-300">
                      <div><strong>{matchup.b_ram_gb} GB</strong> RAM</div>
                      <div><strong>{matchup.b_battery_mah}</strong> mAh</div>
                    </div>
                  </div>
                </div>
              </div>

              <a
                href={getAmazonUrl(matchup.b_display_name)}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm py-3 px-4 rounded-2xl shadow-md transition-colors"
              >
                <span>🛒 Check {matchup.b_display_name} Price on Amazon</span>
                <span>↗</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 -mt-8 pb-16 space-y-10">
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80">
            <div className="flex items-center gap-2.5 mb-4">
              <span className="w-3 h-3 rounded-full bg-indigo-600" />
              <h3 className="font-extrabold text-lg text-slate-900">
                Reasons to pick {matchup.a_display_name}
              </h3>
            </div>
            {reasonsA.length > 0 ? (
              <ul className="space-y-2.5 text-sm text-slate-700">
                {reasonsA.map((r, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold mt-0.5">✔</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Solid all-around specification profile in its class.</p>
            )}
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80">
            <div className="flex items-center gap-2.5 mb-4">
              <span className="w-3 h-3 rounded-full bg-rose-600" />
              <h3 className="font-extrabold text-lg text-slate-900">
                Reasons to pick {matchup.b_display_name}
              </h3>
            </div>
            {reasonsB.length > 0 ? (
              <ul className="space-y-2.5 text-sm text-slate-700">
                {reasonsB.map((r, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold mt-0.5">✔</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Competitive daily driver performance and value.</p>
            )}
          </div>
        </section>

        <section className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80">
          <h3 className="text-xl font-extrabold text-slate-900 mb-6">Visual Spec Breakdown</h3>
          <div className="space-y-6">
            {visualBars.map((bar) => {
              const valA = parseNum(matchup[`a_${bar.key}`]);
              const valB = parseNum(matchup[`b_${bar.key}`]);
              if (valA === null && valB === null) return null;

              const safeA = valA ?? 0;
              const safeB = valB ?? 0;
              const maxVal = Math.max(safeA, safeB, 1);
              const pctA = Math.round((safeA / maxVal) * 100);
              const pctB = Math.round((safeB / maxVal) * 100);

              return (
                <div key={bar.key} className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className={`font-bold ${safeA >= safeB ? 'text-indigo-600' : 'text-slate-600'}`}>
                      {matchup.a_display_name}: {valA !== null ? `${valA}${bar.unit}` : 'N/A'}
                    </span>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                      {bar.label}
                    </span>
                    <span className={`font-bold ${safeB >= safeA ? 'text-rose-600' : 'text-slate-600'}`}>
                      {valB !== null ? `${valB}${bar.unit}` : 'N/A'} :{matchup.b_display_name}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 items-center">
                    <div className="h-3 bg-slate-100 rounded-l-full overflow-hidden flex justify-end">
                      <div
                        className={`h-full rounded-l-full ${safeA >= safeB ? 'bg-indigo-600' : 'bg-indigo-300'}`}
                        style={{ width: `${pctA}%` }}
                      />
                    </div>
                    <div className="h-3 bg-slate-100 rounded-r-full overflow-hidden flex justify-start">
                      <div
                        className={`h-full rounded-r-full ${safeB >= safeA ? 'bg-rose-600' : 'bg-rose-300'}`}
                        style={{ width: `${pctB}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-6">
          <h3 className="text-2xl font-extrabold text-slate-900">Full Technical Specifications</h3>
          {sections.map((section) => (
            <div key={section.title} className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">{section.icon}</span>
                  <h4 className="font-extrabold text-base text-slate-900">{section.title}</h4>
                </div>
                <div className="hidden sm:grid grid-cols-2 gap-8 text-xs font-bold uppercase tracking-wider text-slate-400 w-2/3">
                  <span className="truncate">{matchup.a_display_name}</span>
                  <span className="truncate">{matchup.b_display_name}</span>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {section.rows.map((row) => {
                  const rawA = matchup[`a_${row.key}`];
                  const rawB = matchup[`b_${row.key}`];
                  const numA = row.numeric ? parseNum(rawA) : null;
                  const numB = row.numeric ? parseNum(rawB) : null;

                  const aWins = numA !== null && numB !== null && numA > numB;
                  const bWins = numA !== null && numB !== null && numB > numA;

                  return (
                    <div
                      key={row.key}
                      className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 px-6 py-4 text-sm items-center hover:bg-slate-50/80 transition-colors"
                    >
                      <div className="font-semibold text-slate-500">{row.label}</div>

                      <div className={`font-bold flex items-center gap-2 ${aWins ? 'text-indigo-700' : 'text-slate-800'}`}>
                        <span className="sm:hidden text-xs font-normal text-slate-400">{matchup.a_display_name}:</span>
                        <span>{formatCell(rawA, row.suffix)}</span>
                        {aWins && (
                          <span className="text-[11px] font-extrabold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                            Better
                          </span>
                        )}
                      </div>

                      <div className={`font-bold flex items-center gap-2 ${bWins ? 'text-rose-700' : 'text-slate-800'}`}>
                        <span className="sm:hidden text-xs font-normal text-slate-400">{matchup.b_display_name}:</span>
                        <span>{formatCell(rawB, row.suffix)}</span>
                        {bWins && (
                          <span className="text-[11px] font-extrabold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                            Better
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        <section className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 space-y-6">
          <h3 className="text-2xl font-extrabold text-slate-900">
            {matchup.a_display_name} vs {matchup.b_display_name}: Verdict & FAQs
          </h3>
          <div className="space-y-4">
            {faqs.map((item, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                <h4 className="font-bold text-slate-900 text-base mb-1.5">{item.q}</h4>
                <p className="text-sm text-slate-600 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {related && related.length > 0 && (
          <section className="pt-6">
            <h3 className="text-xl font-extrabold text-slate-900 mb-4">
              More {matchup.a_display_name} Comparisons
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/${item.slug}`}
                  className="group bg-white p-4 rounded-2xl border border-slate-200 hover:border-indigo-500 hover:shadow-md transition-all flex items-center justify-between"
                >
                  <div className="text-sm font-bold text-slate-800 group-hover:text-indigo-600 truncate pr-2">
                    {item.a_display_name} <span className="text-slate-400 font-normal">vs</span> {item.b_display_name}
                  </div>
                  <span className="text-slate-400 group-hover:text-indigo-600 font-bold text-sm">→</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

