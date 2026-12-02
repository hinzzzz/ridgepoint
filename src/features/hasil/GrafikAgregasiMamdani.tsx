import { hitungKeanggotaan, type OutputFuzzy, type TitikKurva } from '@/engine'

const W = 640
const H = 220
const PAD = { l: 38, r: 18, t: 22, b: 30 }
const PW = W - PAD.l - PAD.r
const PH = H - PAD.t - PAD.b

const WARNA_OUTPUT = ['var(--bad)', 'var(--warn)', 'var(--sky-700)', 'var(--ok)'] as const

function jalurHimpunanOutput(
  h: OutputFuzzy['himpunan'][number],
  min: number,
  maks: number,
  sx: (x: number) => number,
  sy: (mu: number) => number,
): string {
  const xs = new Set<number>()
  for (let i = 0; i <= 50; i++) {
    xs.add(min + ((maks - min) * i) / 50)
  }
  for (const p of [h.a, h.b, h.c, h.d]) {
    if (typeof p === 'number' && Number.isFinite(p) && p >= min && p <= maks) xs.add(p)
  }
  const pts = [...xs].sort((a, b) => a - b)
  return pts
    .map((x, i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(1)} ${sy(hitungKeanggotaan(h, x)).toFixed(1)}`)
    .join(' ')
}

export function GrafikAgregasiMamdani({
  output,
  kurvaAgregat,
  centroid,
  labelAria,
}: {
  output: OutputFuzzy
  kurvaAgregat: readonly TitikKurva[]
  centroid: number
  labelAria: string
}) {
  const min = output.min
  const maks = output.maks
  const bentang = Math.max(1e-9, maks - min)
  const sx = (x: number) => PAD.l + ((Math.min(maks, Math.max(min, x)) - min) / bentang) * PW
  const sy = (mu: number) => PAD.t + (1 - mu) * PH

  const areaPts = kurvaAgregat.map((p) => `${sx(p.x).toFixed(1)},${sy(p.mu).toFixed(1)}`).join(' ')
  const areaPolygon = `${sx(min).toFixed(1)},${sy(0).toFixed(1)} ${areaPts} ${sx(maks).toFixed(1)},${sy(0).toFixed(1)}`
  const linePath = kurvaAgregat
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)} ${sy(p.mu).toFixed(1)}`)
    .join(' ')
  const cx = sx(centroid)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round((min + bentang * r) * 100) / 100)
  const centroidTeks = Number.isFinite(centroid) ? centroid.toFixed(2).replace('.', ',') : '–'

  return (
    <figure className="grid gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-3xl" role="img" aria-label={labelAria}>
        <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={PAD.t + PH} stroke="var(--line)" strokeWidth="1" />
        <line x1={PAD.l} y1={PAD.t + PH} x2={PAD.l + PW} y2={PAD.t + PH} stroke="var(--line)" strokeWidth="1" />
        {[0, 0.5, 1].map((y) => (
          <g key={y}>
            <line
              x1={PAD.l}
              y1={sy(y)}
              x2={PAD.l + PW}
              y2={sy(y)}
              stroke="var(--line)"
              strokeDasharray="2 3"
              opacity="0.6"
            />
            <text x={PAD.l - 6} y={sy(y) + 3.5} textAnchor="end" fontSize="10" fill="var(--muted)">
              {String(y).replace('.', ',')}
            </text>
          </g>
        ))}
        {ticks.map((x) => (
          <text key={x} x={sx(x)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--muted)">
            {x}
          </text>
        ))}
        {output.himpunan.map((h, i) => (
          <path
            key={h.id}
            d={jalurHimpunanOutput(h, min, maks, sx, sy)}
            fill="none"
            stroke={WARNA_OUTPUT[i % WARNA_OUTPUT.length]}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.8"
          />
        ))}
        <polygon points={areaPolygon} fill="var(--sky)" opacity="0.35" />
        <path d={linePath} fill="none" stroke="var(--sky-700)" strokeWidth="2.2" />
        <line x1={cx} y1={PAD.t - 4} x2={cx} y2={PAD.t + PH} stroke="var(--primary)" strokeWidth="2.4" />
        <text
          x={Math.min(PAD.l + PW - 48, Math.max(PAD.l + 48, cx))}
          y={PAD.t - 8}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="var(--fg)"
        >
          Centroid = {centroidTeks}
        </text>
      </svg>
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>Area biru = agregasi (max)</span>
        <span>Garis tegak = centroid ({centroidTeks})</span>
        {output.himpunan.map((h, i) => (
          <span key={h.id} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden
              className="inline-block h-0.5 w-3"
              style={{ background: WARNA_OUTPUT[i % WARNA_OUTPUT.length] }}
            />
            {h.label}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
