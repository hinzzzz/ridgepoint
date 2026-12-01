import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { S } from '@/lib/strings'
import { snapSheet } from './logika'

const PEEK = 104

function titikHenti(): number[] {
  const vh = typeof window === 'undefined' ? 800 : window.innerHeight
  return [PEEK, Math.round(vh * 0.5), Math.round(vh * 0.88)]
}

/** Bottom sheet yang bisa ditarik (pointer) atau diatur keyboard (panah / Enter). `dorong` yang naik membuka sheet dari posisi peek. */
export function BottomSheet({ children, judul, dorong }: { children: ReactNode; judul: string; dorong: number }) {
  const [tinggi, setTinggi] = useState(PEEK)
  const [seret, setSeret] = useState(false)
  const sesi = useRef<{ y0: number; h0: number; yTerakhir: number; tTerakhir: number; v: number; gerak: boolean } | null>(null)

  const ke = useCallback((arah: 1 | -1) => {
    const t = titikHenti()
    setTinggi((h) => {
      const i = t.indexOf(snapSheet(h, t))
      return t[Math.min(t.length - 1, Math.max(0, i + arah))]
    })
  }, [])

  useEffect(() => {
    if (dorong === 0) return
    setTinggi((h) => (h <= PEEK + 4 ? titikHenti()[1] : h))
  }, [dorong])

  useEffect(() => {
    const f = () => setTinggi((h) => snapSheet(h, titikHenti()))
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])

  const mulai = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    sesi.current = { y0: e.clientY, h0: tinggi, yTerakhir: e.clientY, tTerakhir: e.timeStamp, v: 0, gerak: false }
    setSeret(true)
  }
  const gerak = (e: PointerEvent<HTMLButtonElement>) => {
    const s = sesi.current
    if (!s) return
    const t = titikHenti()
    const dt = Math.max(1, e.timeStamp - s.tTerakhir)
    s.v = (s.yTerakhir - e.clientY) / dt
    s.yTerakhir = e.clientY
    s.tTerakhir = e.timeStamp
    if (Math.abs(e.clientY - s.y0) > 4) s.gerak = true
    setTinggi(Math.min(t[t.length - 1], Math.max(t[0], s.h0 + (s.y0 - e.clientY))))
  }
  const selesai = (e: PointerEvent<HTMLButtonElement>) => {
    const s = sesi.current
    sesi.current = null
    setSeret(false)
    if (!s) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    const t = titikHenti()
    if (!s.gerak) { setTinggi((h) => (h >= t[2] - 4 ? t[0] : t[t.indexOf(snapSheet(h, t)) + 1] ?? t[0])); return }
    setTinggi((h) => snapSheet(h, t, s.v))
  }
  const tombol = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowUp') { e.preventDefault(); ke(1) }
    else if (e.key === 'ArrowDown') { e.preventDefault(); ke(-1) }
    else if (e.key === 'Home') { e.preventDefault(); setTinggi(titikHenti()[0]) }
    else if (e.key === 'End') { e.preventDefault(); setTinggi(titikHenti()[2]) }
  }

  const t = titikHenti()
  return (
    <section
      aria-label={judul}
      style={{ height: tinggi, transition: seret ? 'none' : 'height 200ms ease-out' }}
      className="fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-lg border border-b-0 border-line bg-surface shadow-[var(--shadow)]"
    >
      <button
        type="button" aria-label={S.hasil.daftar.sheet} aria-expanded={tinggi > t[0] + 4}
        onPointerDown={mulai} onPointerMove={gerak} onPointerUp={selesai} onPointerCancel={selesai} onKeyDown={tombol}
        className="grid h-11 shrink-0 cursor-grab touch-none place-items-center active:cursor-grabbing"
      >
        <span aria-hidden className="h-1.5 w-12 rounded-full bg-line" />
      </button>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">{children}</div>
    </section>
  )
}
