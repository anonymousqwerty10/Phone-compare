// Forgiving phone search: handles "s26ultra", "iphone17 pro max", "pixle 10", "samsung s 26", etc.
// Pure functions, safe to import from both server and client components.

export type PhoneLite = {
  slug: string
  display_name: string
  rating: number | null
  chipset: string | null
}

export function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/\+/g, ' plus ')
    .replace(/&/g, ' and ')
    .replace(/([a-z])(\d)/g, '$1 $2') // s26 -> s 26
    .replace(/(\d)([a-z])/g, '$1 $2') // 17pro -> 17 pro
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const compact = (s: string) => normalize(s).replace(/\s+/g, '')

// Damerau-Levenshtein (optimal string alignment) – counts a swap ("pixle") as 1 edit
function editDistance(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)])
  for (let j = 0; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      }
    }
  }
  return d[m][n]
}

// 3 = exact, 2 = prefix, 1 = typo-tolerant, 0 = no match
function scoreToken(q: string, nameTokens: string[], isLast: boolean): number {
  let best = 0
  const isNumeric = /^\d+$/.test(q)
  for (const t of nameTokens) {
    if (t === q) return 3
    if (q.length >= 3 && t.startsWith(q)) best = Math.max(best, 2)
    else if (isLast && isNumeric && t.startsWith(q)) best = Math.max(best, 2) // still typing "1" -> "10"
    else if (q.length >= 4 && !isNumeric && q[0] === t[0]) {
      const allowed = q.length >= 5 ? 2 : 1
      if (Math.abs(q.length - t.length) <= allowed && editDistance(q, t) <= allowed) best = Math.max(best, 1)
    }
  }
  return best
}

export function searchPhones<T extends PhoneLite>(phones: T[], rawQuery: string, limit = 24): T[] {
  const q = normalize(rawQuery)
  if (q.length < 1) return []
  const qTokens = q.split(' ')
  const qCompact = q.replace(/\s+/g, '')

  const scored: { phone: T; score: number; matched: number }[] = []

  for (const phone of phones) {
    const name = normalize(phone.display_name)
    const nameTokens = name.split(' ')
    let total = 0
    let matched = 0
    qTokens.forEach((tok, i) => {
      const s = scoreToken(tok, nameTokens, i === qTokens.length - 1)
      if (s > 0) {
        matched++
        total += s
      }
    })

    const nameCompact = name.replace(/\s+/g, '')
    const compactHit = qCompact.length >= 3 && nameCompact.includes(qCompact)
    if (compactHit) total += 6
    if (name.startsWith(q)) total += 3

    const allMatched = matched === qTokens.length
    const partial = matched >= Math.ceil(qTokens.length / 2) && matched > 0
    if (!allMatched && !compactHit && !partial) continue

    // fully-matching results always outrank partial ones
    const score = total + (allMatched || compactHit ? 100 : 0) + (phone.rating ?? 0) / 100
    scored.push({ phone, score, matched })
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.phone)
}

// Always build slugs in one consistent (alphabetical) order so each pair has one canonical URL
export function pairSlug(a: string, b: string): string {
  return [a, b].sort().join('-vs-')
}

export function brandOf(displayName: string): string {
  return displayName.split(' ')[0]
}
