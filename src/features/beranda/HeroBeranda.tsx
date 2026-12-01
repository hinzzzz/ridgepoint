import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { S } from '@/lib/strings'

// Siluet berlapis dibangkitkan dari gelombang sinus (tanpa aset). Lapisan jauh -> dekat.
const H = 420
const X0 = -700
const X1 = 1900
const LAYERS = [
  { base: 170, amp: 50, f: 0.011, p: 0.4, k: 1 },
  { base: 215, amp: 54, f: 0.013, p: 1.9, k: 2 },
  { base: 262, amp: 52, f: 0.015, p: 3.1, k: 3 },
  { base: 305, amp: 48, f: 0.017, p: 4.4, k: 4 },
  { base: 345, amp: 40, f: 0.02, p: 5.2, k: 5 },
  { base: 385, amp: 30, f: 0.024, p: 0.9, k: 6 },
]
type Layer = (typeof LAYERS)[number]
const waveY = (l: Layer, x: number) =>
  l.base - l.amp * (0.6 * Math.sin(x * l.f + l.p) + 0.4 * Math.sin(x * l.f * 2.7 + l.p * 2))
const pathOf = (l: Layer) => {
  let d = `M${X0} ${H}`
  for (let x = X0; x <= X1; x += 25) d += ` L${x} ${waveY(l, x).toFixed(1)}`
  return `${d} L${X1} ${H}Z`
}

// Contoh titik kandidat ilustrasi: skor tetap agar tampilan konsisten.
const MARKERS = [
  { layer: 2, x: 300, score: 87.8 },
  { layer: 3, x: 470, score: 74.6 },
  { layer: 2, x: 610, score: 77.1 },
  { layer: 4, x: 720, score: 68.5 },
  { layer: 3, x: 850, score: 60.3 },
  { layer: 5, x: 560, score: 84.2 },
  { layer: 4, x: 960, score: 71.4 },
  { layer: 5, x: 840, score: 64.9 },
  { layer: 3, x: 1010, score: 81.0 },
]
const TOP3 = new Set([...MARKERS.keys()].sort((a, b) => MARKERS[b].score - MARKERS[a].score).slice(0, 3))
const NEAR_PX = 110

type Active = { i: number; x: number; y: number }

export function HeroBeranda() {
  const root = useRef<HTMLDivElement>(null)
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const [active, setActive] = useState<Active | null>(null)

  // Parallax kursor + scroll, dibatasi satu update per frame; mati bila reduced motion.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let mx = 0
    const apply = () => {
      raf = 0
      root.current?.style.setProperty('--mx', String(mx))
      root.current?.style.setProperty('--py', String(Math.min(window.scrollY, 500)))
    }
    const sched = () => { raf = raf || requestAnimationFrame(apply) }
    const move = (e: globalThis.PointerEvent) => { mx = (e.clientX / window.innerWidth - 0.5) * 2; sched() }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('scroll', sched, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', sched)
      cancelAnimationFrame(raf)
    }
  }, [])

  const show = (i: number) => {
    const el = dots.current[i]
    const box = root.current?.getBoundingClientRect()
    if (!el || !box) return
    const b = el.getBoundingClientRect()
    setActive({ i, x: b.left + b.width / 2 - box.left, y: b.top + b.height / 2 - box.top })
  }
  const onMove = (e: PointerEvent) => {
    let best = -1
    let bd = NEAR_PX
    dots.current.forEach((el, i) => {
      if (!el) return
      const b = el.getBoundingClientRect()
      const d = Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2))
      if (d < bd) { bd = d; best = i }
    })
    if (best < 0) setActive(null)
    else show(best)
  }

  const layerStyle = (k: number) => ({
    transform: `translate(calc(var(--mx, 0) * ${-5 * k}px), calc(var(--py, 0) * ${-0.025 * k}px))`,
    transition: 'transform 0.25s ease-out',
  })
  const veil = (cls: string, cy: number) => (
    <ellipse className={cls} cx="600" cy={cy} rx="900" ry="55" fill="url(#lapisan-kabut)" />
  )

  return (
    <div
      ref={root}
      onPointerMove={onMove}
      onPointerLeave={() => setActive(null)}
      className="relative left-1/2 h-[320px] w-screen -translate-x-1/2 sm:h-[460px]"
      style={{ maskImage: 'linear-gradient(to bottom, transparent 0, #000 30%)', WebkitMaskImage: 'linear-gradient(to bottom, transparent 0, #000 30%)' }}
    >
      <svg viewBox={`0 0 1200 ${H}`} preserveAspectRatio="xMidYMax slice" role="group" aria-label={S.hero.label} className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <radialGradient id="lapisan-kabut">
            <stop offset="0" stopColor="var(--bg)" stopOpacity="0.75" />
            <stop offset="1" stopColor="var(--bg)" stopOpacity="0" />
          </radialGradient>
        </defs>
        {LAYERS.map((l, li) => (
          <g key={li}>
            {li === 2 && veil('efek-a', 250)}
            {li === 4 && veil('efek-b', 330)}
            <g style={layerStyle(l.k)}>
              <path d={pathOf(l)} fill={`var(--r${li + 1})`} />
              {MARKERS.map((m, i) => m.layer === li && (
                <g key={i}>
                  {TOP3.has(i) && <circle cx={m.x} cy={waveY(l, m.x)} r="13" fill="none" stroke="var(--sky)" strokeWidth="2" />}
                  <circle
                    ref={(el) => { dots.current[i] = el }}
                    cx={m.x} cy={waveY(l, m.x)} r="6" fill="var(--paper)" stroke="var(--sky)" strokeWidth="2"
                    tabIndex={0} role="img" aria-label={`${S.hero.kandidat[i]}, ${S.hero.skor} ${m.score}`}
                    onFocus={() => show(i)} onBlur={() => setActive(null)}
                    style={{ transform: active?.i === i ? 'scale(1.8)' : 'scale(1)', transformBox: 'fill-box', transformOrigin: 'center', transition: 'transform 0.15s' }}
                  />
                </g>
              ))}
            </g>
          </g>
        ))}
      </svg>
      {active && (
        <div aria-hidden className="pointer-events-none absolute z-10 w-max -translate-x-1/2 -translate-y-[135%] rounded-md border border-line bg-surface px-3 py-2 text-sm shadow-[var(--shadow)]" style={{ left: active.x, top: active.y }}>
          <p className="font-semibold">{S.hero.kandidat[active.i]}</p>
          <p className="num text-muted">{S.hero.skor} {MARKERS[active.i].score}</p>
        </div>
      )}
    </div>
  )
}
