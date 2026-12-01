import { S } from '@/lib/strings'
import { formatAngka, type GrafikHimpunan } from './logika'

const W = 320, H = 176, ML = 34, MR = 12, MT = 12, MB = 30
const PW = W - ML - MR, PH = H - MT - MB

function tick(id: GrafikHimpunan['id'], x: number): string {
  if (id === 'harga') return `${Math.round(x / 1000)}rb`
  if (id === 'jarak') return x < 10 ? x.toFixed(1).replace('.', ',') : String(Math.round(x))
  return Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', ',')
}

/** Mini-grafik fungsi keanggotaan (SVG buatan sendiri). Kurva dihitung di logika.ts dari fungsi engine. */
export function GrafikKeanggotaan({ g }: { g: GrafikHimpunan }) {
  const [lo, hi] = g.domain
  const sx = (x: number) => ML + ((x - lo) / (hi - lo)) * PW
  const sy = (y: number) => MT + (1 - y) * PH
  const jalur = (k: GrafikHimpunan['kurva'][number]) => k.titik.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')
  const xt = [0, 1, 2, 3, 4].map((i) => lo + ((hi - lo) * i) / 4)
  const mx = sx(g.penandaX)
  const [kb, kk] = g.kurva
  const ket = `${S.hasil.fuzzy.grafikLabel} ${g.judul}. Nilai ${g.nilai}. ${kb.nama} ${formatAngka(g.derajat[0])}, ${kk.nama} ${formatAngka(g.derajat[1])}.`
  return (
    <figure className="grid gap-2 rounded-lg border border-line p-3">
      <figcaption className="text-sm font-semibold">{g.judul}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ket} className="h-auto w-full">
        {[0, 0.5, 1].map((y) => (
          <g key={y}>
            <line x1={ML} x2={W - MR} y1={sy(y)} y2={sy(y)} stroke="var(--line)" strokeWidth="1" />
            <text x={ML - 6} y={sy(y) + 4} textAnchor="end" fontSize="10" fill="var(--muted)" className="num">{String(y).replace('.', ',')}</text>
          </g>
        ))}
        {xt.map((x, i) => (
          <text key={i} x={sx(x)} y={H - 12} textAnchor={i === 0 ? 'start' : i === 4 ? 'end' : 'middle'} fontSize="10" fill="var(--muted)" className="num">{tick(g.id, x)}</text>
        ))}
        <path d={jalur(kb)} fill="none" stroke="var(--sky-700)" strokeWidth="2.5" strokeLinejoin="round" />
        <path d={jalur(kk)} fill="none" stroke="var(--slate)" strokeWidth="2.5" strokeDasharray="6 4" strokeLinejoin="round" />
        <line x1={mx} x2={mx} y1={MT} y2={MT + PH} stroke="var(--fg)" strokeWidth="1.5" strokeDasharray="2 3" />
        {([kb, kk] as const).map((k, i) => (
          <circle key={k.nama} cx={mx} cy={sy(g.derajat[i])} r="4.5" fill={k.baik ? 'var(--sky-700)' : 'var(--slate)'} stroke="var(--surface)" strokeWidth="1.5" />
        ))}
      </svg>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        <li className="flex items-center gap-1.5"><span aria-hidden className="inline-block h-0.5 w-5 bg-[var(--sky-700)]" />{kb.nama} = <b className="num">{formatAngka(g.derajat[0])}</b></li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="inline-block w-5 border-t-2 border-dashed border-[var(--slate)]" />{kk.nama} = <b className="num">{formatAngka(g.derajat[1])}</b></li>
      </ul>
      {g.terpotong && <p className="text-xs text-muted">{S.hasil.fuzzy.terpotong}</p>}
    </figure>
  )
}
