'use client'

import { useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { searchPhones, pairSlug, type PhoneLite } from './search'

type Props = { phones: PhoneLite[] }

function Combobox({
  label,
  phones,
  value,
  onSelect,
}: {
  label: string
  phones: PhoneLite[]
  value: PhoneLite | null
  onSelect: (p: PhoneLite | null) => void
}) {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  const options = useMemo(
    () => (text.trim() ? searchPhones(phones, text, 8) : phones.slice(0, 8)),
    [phones, text]
  )

  const choose = (p: PhoneLite) => {
    onSelect(p)
    setText('')
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative flex-1 min-w-0">
      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">{label}</label>
      {value ? (
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="w-full flex items-center justify-between gap-2 px-4 py-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-left cursor-pointer"
        >
          <span className="font-bold text-slate-900 truncate">{value.display_name}</span>
          <span className="text-xs font-bold text-indigo-600 shrink-0">Change ✕</span>
        </button>
      ) : (
        <>
          <input
            type="text"
            value={text}
            placeholder="Type a phone name…"
            autoComplete="off"
            onChange={(e) => {
              setText(e.target.value)
              setOpen(true)
              setActive(0)
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(a + 1, options.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(a - 1, 0))
              } else if (e.key === 'Enter' && options[active]) {
                e.preventDefault()
                choose(options[active])
              } else if (e.key === 'Escape') setOpen(false)
            }}
            className="w-full px-4 py-3.5 rounded-xl bg-white border border-slate-300 text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
          {open && options.length > 0 && (
            <ul className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl max-h-72 overflow-auto">
              {options.map((p, i) => (
                <li key={p.slug}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(p)}
                    className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between gap-3 cursor-pointer ${
                      i === active ? 'bg-indigo-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-semibold text-slate-900 truncate">{p.display_name}</span>
                    {p.rating != null && <span className="text-xs text-slate-400 shrink-0">{p.rating}/100</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

export default function PhonePicker({ phones }: Props) {
  const router = useRouter()
  const [a, setA] = useState<PhoneLite | null>(null)
  const [b, setB] = useState<PhoneLite | null>(null)
  const same = a && b && a.slug === b.slug
  const ready = a && b && !same

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-5 sm:p-6 text-left">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
        <Combobox label="Phone 1" phones={phones} value={a} onSelect={setA} />
        <div className="hidden sm:flex h-[50px] items-center text-xs font-black text-indigo-600">VS</div>
        <Combobox label="Phone 2" phones={phones} value={b} onSelect={setB} />
        <button
          type="button"
          disabled={!ready}
          onClick={() => ready && router.push(`/compare/${pairSlug(a!.slug, b!.slug)}`)}
          className="px-7 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-extrabold transition-colors cursor-pointer"
        >
          Compare
        </button>
      </div>
      {same && <p className="mt-3 text-sm text-rose-600">Pick two different phones.</p>}
    </div>
  )
}

