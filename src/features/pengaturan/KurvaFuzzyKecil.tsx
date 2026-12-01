import { naik, turun } from '@/engine'
import type { KodeKriteria } from '@/lib/kriteria'

interface DefinisiKurva {
  kode: KodeKriteria
  judul: string
  domain: [number, number]
  batas: [number, number]
  fnBaik: (x: number) => number
  formatX: (x: number) => string
}

const KURVA_KRITERIA: readonly DefinisiKurva[] = [
  {
    kode: 'C1',
    judul: 'C1 · IPK (Benefit)',
    domain: [2.5, 4.0],
    batas: [3.0, 3.75],
    fnBaik: (x) => naik(x, 3.0, 3.75),
    formatX: (x) => x.toFixed(2).replace('.', ','),
  },
  {
    kode: 'C2',
    judul: 'C2 · Tes Teknis (Benefit)',
    domain: [40, 100],
    batas: [55, 86],
    fnBaik: (x) => naik(x, 55, 86),
    formatX: (x) => String(x),
  },
  {
    kode: 'C3',
    judul: 'C3 · Microteaching (Benefit)',
    domain: [40, 100],
    batas: [55, 86],
    fnBaik: (x) => naik(x, 55, 86),
    formatX: (x) => String(x),
  },
  {
    kode: 'C4',
    judul: 'C4 · Beban SKS (Cost)',
    domain: [12, 26],
    batas: [16, 23],
    fnBaik: (x) => turun(x, 16, 23),
    formatX: (x) => String(x),
  },
]

const W = 240
const H = 96
const PAD = { l: 24, r: 12, t: 10, b: 22 }
const PW = W - PAD.l - PAD.r
const PH = H - PAD.t - PAD.b

function jalur(fn: (x: number) => number, domain: [number, number], batas: [number, number]): string {
  const xs = new Set<number>()
  for (let i = 0; i <= 40; i++) xs.add(domain[0] + ((domain[1] - domain[0]) * i) / 40)
  xs.add(batas[0])
  xs.add(batas[1])
  const pts = [...xs].sort((a, b) => a - b)
  const sx = (x: number) => PAD.l + ((x - domain[0]) / (domain[1] - domain[0])) * PW
  const sy = (y: number) => PAD.t + (1 - y) * PH
  return pts.map((x, i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(1)} ${sy(fn(x)).toFixed(1)}`).join(' ')
}

export function KurvaFuzzyKecil() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {KURVA_KRITERIA.map((k) => {
        const sx = (x: number) => PAD.l + ((x - k.domain[0]) / (k.domain[1] - k.domain[0])) * PW
        return (
          <figure key={k.kode} className="rounded-md border border-line bg-bg/40 p-3">
            <figcaption className="text-xs font-semibold">{k.judul}</figcaption>
            <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label={`Kurva keanggotaan fuzzy ${k.judul}`}>
              <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={PAD.t + PH} stroke="var(--line)" strokeWidth="1" />
              <line x1={PAD.l} y1={PAD.t + PH} x2={PAD.l + PW} y2={PAD.t + PH} stroke="var(--line)" strokeWidth="1" />
              <path d={jalur((x) => 1 - k.fnBaik(x), k.domain, k.batas)} fill="none" stroke="var(--warn)" strokeWidth="2" strokeDasharray="4 3" />
              <path d={jalur(k.fnBaik, k.domain, k.batas)} fill="none" stroke="var(--ok)" strokeWidth="2.2" />
              <text x={PAD.l - 4} y={PAD.t + 4} textAnchor="end" fontSize="9" fill="var(--muted)">1</text>
              <text x={PAD.l - 4} y={PAD.t + PH + 3} textAnchor="end" fontSize="9" fill="var(--muted)">0</text>
              <text x={sx(k.batas[0])} y={H - 5} textAnchor="middle" fontSize="9.5" fill="var(--fg)">{k.formatX(k.batas[0])}</text>
              <text x={sx(k.batas[1])} y={H - 5} textAnchor="middle" fontSize="9.5" fill="var(--fg)">{k.formatX(k.batas[1])}</text>
            </svg>
          </figure>
        )
      })}
    </div>
  )
}
