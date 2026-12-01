import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { cn } from '@/lib/cn'

export interface Rentang { min: number; maks: number }

type Props = {
  label: string
  /** Batas mutlak slider. */
  batas: Rentang
  value: Rentang
  step: number
  onChange: (v: Rentang) => void
  format: (n: number) => string
  /** Mengurai teks input; null bila tidak valid. */
  parse: (teks: string) => number | null
  labelMin?: string
  labelMaks?: string
}

const klem = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

/**
 * Rentang min-maks dengan dua handle (role="slider"), input angka, dan navigasi keyboard:
 * panah = 1 langkah, PageUp/PageDown = 10 langkah, Home/End = ke ujung yang diizinkan.
 */
export function RentangGanda({ label, batas, value, step, onChange, format, parse, labelMin = 'Minimum', labelMaks = 'Maksimum' }: Props) {
  const id = useId()
  const jalur = useRef<HTMLDivElement>(null)
  const handle = { min: useRef<HTMLDivElement>(null), maks: useRef<HTMLDivElement>(null) }
  const seret = useRef<'min' | 'maks' | 'tunda' | null>(null)
  const lebar = Math.max(1, batas.maks - batas.min)
  const pos = (n: number) => `${(klem((n - batas.min) / lebar, 0, 1) * 100).toFixed(3)}%`
  const bulat = (x: number) => klem(batas.min + Math.round((x - batas.min) / step) * step, batas.min, batas.maks)

  const set = (which: 'min' | 'maks', v: number) => {
    const n = bulat(v)
    if (which === 'min') onChange({ min: Math.min(n, value.maks), maks: value.maks })
    else onChange({ min: value.min, maks: Math.max(n, value.min) })
  }

  const dariX = (clientX: number): number => {
    const r = jalur.current?.getBoundingClientRect()
    if (!r || r.width === 0) return value.min
    return batas.min + klem((clientX - r.left) / r.width, 0, 1) * lebar
  }

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    const v = dariX(e.clientX)
    const dMin = Math.abs(v - value.min)
    const dMaks = Math.abs(v - value.maks)
    let which: 'min' | 'maks' | 'tunda'
    if (value.min === value.maks) which = dMin < step ? 'tunda' : v < value.min ? 'min' : 'maks' // bertumpuk: arah geser menentukan
    else which = dMin <= dMaks ? 'min' : 'maks'
    seret.current = which
    e.currentTarget.setPointerCapture(e.pointerId)
    if (which !== 'tunda') { set(which, v); handle[which].current?.focus() }
    e.preventDefault()
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    let which = seret.current
    if (!which) return
    const v = dariX(e.clientX)
    if (which === 'tunda') {
      if (Math.abs(v - value.min) < step / 2) return
      which = v < value.min ? 'min' : 'maks'
      seret.current = which
      handle[which].current?.focus()
    }
    set(which, v)
  }
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    seret.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
  }

  const onKey = (which: 'min' | 'maks') => (e: KeyboardEvent<HTMLDivElement>) => {
    const sekarang = value[which]
    const lo = which === 'min' ? batas.min : value.min
    const hi = which === 'min' ? value.maks : batas.maks
    let n: number | null = null
    switch (e.key) {
      case 'ArrowRight': case 'ArrowUp': n = sekarang + step; break
      case 'ArrowLeft': case 'ArrowDown': n = sekarang - step; break
      case 'PageUp': n = sekarang + step * 10; break
      case 'PageDown': n = sekarang - step * 10; break
      case 'Home': n = lo; break
      case 'End': n = hi; break
      default: return
    }
    e.preventDefault()
    set(which, klem(n, lo, hi))
  }

  const sama = value.min === value.maks
  return (
    <div role="group" aria-labelledby={`${id}-l`} className="grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span id={`${id}-l`} className="text-sm font-medium">{label}</span>
        <output className="num text-sm text-muted" aria-live="polite">{format(value.min)} – {format(value.maks)}</output>
      </div>
      <div
        ref={jalur}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="relative mx-3 h-11 cursor-pointer touch-none select-none"
      >
        <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-line" />
        <div className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-accent" style={{ left: pos(value.min), right: `calc(100% - ${pos(value.maks)})` }} />
        {(['min', 'maks'] as const).map((which) => (
          <div
            key={which}
            ref={handle[which]}
            role="slider"
            tabIndex={0}
            aria-label={which === 'min' ? `${label}, minimum` : `${label}, maksimum`}
            aria-orientation="horizontal"
            aria-valuemin={which === 'min' ? batas.min : value.min}
            aria-valuemax={which === 'min' ? value.maks : batas.maks}
            aria-valuenow={value[which]}
            aria-valuetext={format(value[which])}
            onKeyDown={onKey(which)}
            className={cn(
              'absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-surface shadow-[var(--shadow)]',
              // Saat bertumpuk di ujung kanan, handle min di atas agar bisa digeser ke kiri.
              which === 'min' && sama && value.min >= batas.maks ? 'z-10' : 'focus:z-10',
            )}
            style={{ left: pos(value[which]) }}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <KotakAngka label={labelMin} value={value.min} format={format} parse={parse} onCommit={(n) => set('min', n)} />
        <KotakAngka label={labelMaks} value={value.maks} format={format} parse={parse} onCommit={(n) => set('maks', n)} />
      </div>
      <p className="text-xs text-muted">Batas dari data: {format(batas.min)} – {format(batas.maks)}. Panah menggeser satu langkah ({format(step)}), PageUp/PageDown sepuluh langkah.</p>
    </div>
  )
}

const PESAN_ANGKA = 'Isi dengan angka, mis. 25.000.'

function KotakAngka({ label, value, format, parse, onCommit }: { label: string; value: number; format: (n: number) => string; parse: (t: string) => number | null; onCommit: (n: number) => void }) {
  const id = useId()
  const [teks, setTeks] = useState(format(value))
  const [mengetik, setMengetik] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)
  // Ikuti nilai dari handle/penjepitan selama pengguna tidak sedang mengetik.
  useEffect(() => { if (!mengetik) { setTeks(format(value)); setGalat(null) } }, [value, format, mengetik])
  const komit = () => {
    const n = parse(teks)
    if (n === null) { setGalat(PESAN_ANGKA); return }
    setGalat(null)
    setMengetik(false)
    onCommit(n)
  }
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={teks}
        aria-invalid={!!galat}
        aria-describedby={galat ? `${id}-err` : undefined}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => { setTeks(e.target.value); setMengetik(true) }}
        onBlur={komit}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); komit() } }}
        className={cn('num h-11 rounded-md border bg-surface px-3 text-sm', galat ? 'border-bad' : 'border-line')}
      />
      {galat && <p id={`${id}-err`} className="text-sm text-bad">{galat}</p>}
    </div>
  )
}
