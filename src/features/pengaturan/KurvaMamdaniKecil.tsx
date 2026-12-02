import { hitungKeanggotaan, type HimpunanFuzzy, type ModelMamdani } from '@/engine'

const W = 240
const H = 96
const PAD = { l: 24, r: 12, t: 10, b: 22 }
const PW = W - PAD.l - PAD.r
const PH = H - PAD.t - PAD.b

const WARNA_SERI = ['var(--bad)', 'var(--warn)', 'var(--sky-700)', 'var(--ok)'] as const
const WARNA_INPUT = ['var(--warn)', 'var(--sky-700)', 'var(--ok)'] as const

function jalurHimpunan(h: HimpunanFuzzy, min: number, maks: number): string {
  const xs = new Set<number>()
  for (let i = 0; i <= 48; i++) {
    xs.add(min + ((maks - min) * i) / 48)
  }
  for (const p of [h.a, h.b, h.c, h.d]) {
    if (typeof p === 'number' && Number.isFinite(p) && p >= min && p <= maks) xs.add(p)
  }
  const pts = [...xs].sort((a, b) => a - b)
  const bentang = Math.max(1e-9, maks - min)
  const sx = (x: number) => PAD.l + ((x - min) / bentang) * PW
  const sy = (y: number) => PAD.t + (1 - y) * PH
  return pts
    .map((x, i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(1)} ${sy(hitungKeanggotaan(h, x)).toFixed(1)}`)
    .join(' ')
}

function formatBatas(n: number, min: number, maks: number): string {
  if (maks - min <= 5) return n.toFixed(1).replace('.', ',')
  return String(Math.round(n * 100) / 100).replace('.', ',')
}

function GrafikVariabel({
  judul,
  min,
  maks,
  himpunan,
  palet,
}: {
  judul: string
  min: number
  maks: number
  himpunan: readonly HimpunanFuzzy[]
  palet: readonly string[]
}) {
  const tengah = (min + maks) / 2
  const sx = (x: number) => PAD.l + ((x - min) / Math.max(1e-9, maks - min)) * PW
  return (
    <figure className="rounded-md border border-line bg-bg/40 p-3">
      <figcaption className="text-xs font-semibold">{judul}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label={`Kurva keanggotaan ${judul}`}>
        <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={PAD.t + PH} stroke="var(--line)" strokeWidth="1" />
        <line x1={PAD.l} y1={PAD.t + PH} x2={PAD.l + PW} y2={PAD.t + PH} stroke="var(--line)" strokeWidth="1" />
        {himpunan.map((h, i) => (
          <path
            key={h.id}
            d={jalurHimpunan(h, min, maks)}
            fill="none"
            stroke={palet[i % palet.length]}
            strokeWidth="2"
          />
        ))}
        <text x={PAD.l - 4} y={PAD.t + 4} textAnchor="end" fontSize="9" fill="var(--muted)">1</text>
        <text x={PAD.l - 4} y={PAD.t + PH + 3} textAnchor="end" fontSize="9" fill="var(--muted)">0</text>
        <text x={sx(min)} y={H - 5} textAnchor="start" fontSize="9.5" fill="var(--fg)">{formatBatas(min, min, maks)}</text>
        <text x={sx(tengah)} y={H - 5} textAnchor="middle" fontSize="9.5" fill="var(--muted)">{formatBatas(tengah, min, maks)}</text>
        <text x={sx(maks)} y={H - 5} textAnchor="end" fontSize="9.5" fill="var(--fg)">{formatBatas(maks, min, maks)}</text>
      </svg>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
        {himpunan.map((h, i) => (
          <li key={h.id} className="flex items-center gap-1">
            <span aria-hidden className="size-2 rounded-full" style={{ background: palet[i % palet.length] }} />
            {h.label}
          </li>
        ))}
      </ul>
    </figure>
  )
}

export function KurvaMamdaniKecil({ model }: { model: ModelMamdani }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {model.input.map((kr) => (
        <GrafikVariabel
          key={kr.kode}
          judul={`${kr.kode} · ${kr.nama ?? kr.kode}`}
          min={kr.min}
          maks={kr.maks}
          himpunan={kr.himpunan}
          palet={WARNA_INPUT}
        />
      ))}
      <GrafikVariabel
        judul={`Output · ${model.output.nama ?? 'Kelayakan'}`}
        min={model.output.min}
        maks={model.output.maks}
        himpunan={model.output.himpunan}
        palet={WARNA_SERI}
      />
    </div>
  )
}
