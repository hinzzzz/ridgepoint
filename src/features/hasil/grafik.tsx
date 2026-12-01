import { VARIABEL, type Variabel } from '@/engine/types'
import { S } from '@/lib/strings'
import { LABEL_VARIABEL } from '../preferensi/bobot'
import type { BinSkor, Kontribusi } from './logika'

const T = S.hasil.analisis
export const WARNA: Record<Variabel, string> = { harga: 'var(--sky-700)', jarak: 'var(--slate)', jam: 'var(--ok)', popularitas: 'var(--warn)' }
const POLA: Record<Variabel, string | undefined> = { harga: undefined, jarak: '6 3', jam: '2 2', popularitas: '10 3 2 3' }

export interface BarisKontribusi { nama: string; peringkat: number; items: Kontribusi[] }

/** Batang bertumpuk: panjang segmen = poin (bobot x derajat BAIK), skala 0..100. */
export function GrafikKontribusi({ baris }: { baris: BarisKontribusi[] }) {
  const W = 560, ML = 150, MR = 16, MT = 8, RH = 44, MB = 28
  const H = MT + baris.length * RH + MB
  const pw = W - ML - MR
  return (
    <figure className="grid gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.kontribusi.label} className="h-auto w-full">
        {[0, 25, 50, 75, 100].map((x) => (
          <g key={x}>
            <line x1={ML + (x / 100) * pw} x2={ML + (x / 100) * pw} y1={MT} y2={H - MB} stroke="var(--line)" />
            <text x={ML + (x / 100) * pw} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--muted)" className="num">{x}</text>
          </g>
        ))}
        {baris.map((b, i) => {
          let x = 0
          const y = MT + i * RH
          return (
            <g key={b.peringkat}>
              <text x={ML - 8} y={y + RH / 2 + 4} textAnchor="end" fontSize="12" fontWeight="600" fill="var(--fg)">{`#${b.peringkat} ${b.nama.length > 20 ? `${b.nama.slice(0, 19)}…` : b.nama}`}</text>
              {b.items.map((c) => {
                const w = (c.poin / 100) * pw
                const x0 = ML + (x / 100) * pw
                x += c.poin
                return (
                  <g key={c.v}>
                    <rect x={x0} y={y + 8} width={Math.max(0, w)} height={RH - 16} fill={WARNA[c.v]} stroke="var(--surface)" strokeWidth="1.5" rx="2" />
                    {POLA[c.v] && w > 0 && <line x1={x0 + 2} x2={x0 + Math.max(2, w - 2)} y1={y + RH - 11} y2={y + RH - 11} stroke="var(--surface)" strokeWidth="1.5" strokeDasharray={POLA[c.v]} opacity="0.85" />}
                    {w > 26 && <text x={x0 + w / 2} y={y + RH / 2 + 3} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--surface)" className="num">{c.poin.toFixed(0)}</text>}
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {VARIABEL.map((v) => <li key={v} className="flex items-center gap-1.5"><span aria-hidden className="inline-block size-3 rounded-sm" style={{ background: WARNA[v] }} />{LABEL_VARIABEL[v]}</li>)}
      </ul>
      <table className="sr-only">
        <caption>{T.kontribusi.title}</caption>
        <thead><tr><th scope="col">Tempat</th>{VARIABEL.map((v) => <th key={v} scope="col">{LABEL_VARIABEL[v]}</th>)}</tr></thead>
        <tbody>{baris.map((b) => <tr key={b.peringkat}><th scope="row">{`#${b.peringkat} ${b.nama}`}</th>{b.items.map((c) => <td key={c.v}>{c.poin.toFixed(1)}</td>)}</tr>)}</tbody>
      </table>
    </figure>
  )
}

/** Histogram sebaran skor (10 kelompok). */
export function GrafikDistribusi({ bins }: { bins: BinSkor[] }) {
  const W = 560, H = 220, ML = 38, MR = 12, MT = 16, MB = 40
  const pw = W - ML - MR, ph = H - MT - MB
  const maks = Math.max(1, ...bins.map((b) => b.jumlah))
  const langkah = maks <= 5 ? 1 : Math.ceil(maks / 5)
  const yt: number[] = []
  for (let y = 0; y <= maks; y += langkah) yt.push(y)
  const bw = pw / bins.length
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${T.distribusi.label}. ${bins.map((b) => `${b.dari}–${b.sampai}: ${b.jumlah}`).join('; ')}`} className="h-auto w-full">
        {yt.map((y) => (
          <g key={y}>
            <line x1={ML} x2={W - MR} y1={MT + ph - (y / maks) * ph} y2={MT + ph - (y / maks) * ph} stroke="var(--line)" />
            <text x={ML - 6} y={MT + ph - (y / maks) * ph + 4} textAnchor="end" fontSize="11" fill="var(--muted)" className="num">{y}</text>
          </g>
        ))}
        {bins.map((b, i) => {
          const h = (b.jumlah / maks) * ph
          return (
            <g key={i}>
              <rect x={ML + i * bw + 3} y={MT + ph - h} width={bw - 6} height={h} fill="var(--sky-700)" rx="2" />
              {b.jumlah > 0 && <text x={ML + i * bw + bw / 2} y={MT + ph - h - 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--fg)" className="num">{b.jumlah}</text>}
              <text x={ML + i * bw + bw / 2} y={H - 22} textAnchor="middle" fontSize="10.5" fill="var(--muted)" className="num">{`${b.dari}–${b.sampai}`}</text>
            </g>
          )
        })}
        <text x={ML + pw / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--muted)">{T.distribusi.sumbuX}</text>
        <text transform={`translate(11 ${MT + ph / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fill="var(--muted)">{T.distribusi.sumbuY}</text>
      </svg>
    </figure>
  )
}
