import { Badge, Card } from '@/components/ui'
import type { BarisKonsensus, HasilSpk, IdMetode } from '@/engine'
import { S } from '@/lib/strings'
import { fmtAngka, fmtSkorFuzzy } from './logika'

const T = S.hasil.perbandingan

const METODE_KLASIK: readonly { id: IdMetode; label: string; warna: string }[] = [
  { id: 'saw', label: 'SAW', warna: 'var(--sky-700)' },
  { id: 'wp', label: 'WP', warna: 'var(--slate)' },
  { id: 'ahp', label: 'AHP', warna: 'var(--ok)' },
  { id: 'topsis', label: 'TOPSIS', warna: 'var(--warn)' },
]

const METODE_FUZZY: readonly { id: IdMetode; label: string; warna: string }[] = [
  { id: 'sugeno', label: 'Sugeno', warna: 'var(--sky-700)' },
  { id: 'mamdani', label: 'Mamdani', warna: 'var(--ok)' },
]

function GrafikBatangSkor({
  judul,
  baris,
  seri,
  maksNilai,
  formatNilai,
}: {
  judul: string
  baris: readonly BarisKonsensus[]
  seri: readonly { id: IdMetode; label: string; warna: string }[]
  maksNilai: number
  formatNilai: (v: number) => string
}) {
  const rowH = seri.length * 16 + 18
  const labelW = 140
  const chartW = 360
  const totalW = labelW + chartW + 56
  const totalH = baris.length * rowH + 14

  return (
    <Card className="grid gap-3">
      <h3 className="font-display text-xl">{judul}</h3>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {seri.map((s) => (
          <li key={s.id} className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-sm" style={{ background: s.warna }} />
            {s.label}
          </li>
        ))}
      </ul>
      <svg viewBox={`0 0 ${totalW} ${totalH}`} className="w-full" role="img" aria-label={judul}>
        {baris.map((b, bi) => {
          const y0 = 6 + bi * rowH
          return (
            <g key={b.kandidat.id}>
              <text x="2" y={y0 + 16} fontSize="11.5" fontWeight="600" fill="var(--fg)">
                {b.kandidat.kode} {b.kandidat.nama.slice(0, 14)}
              </text>
              {seri.map((s, si) => {
                const v = b.metode[s.id].nilai
                const w = Math.max(0, Math.min(1, v / maksNilai)) * chartW
                const y = y0 + si * 15
                return (
                  <g key={s.id}>
                    <rect x={labelW} y={y + 2} width={chartW} height="10" rx="3" fill="var(--line)" opacity="0.35" />
                    <rect x={labelW} y={y + 2} width={w} height="10" rx="3" fill={s.warna} />
                    <text x={labelW + chartW + 6} y={y + 10.5} fontSize="10" fill="var(--muted)">
                      {formatNilai(v)}
                    </text>
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
    </Card>
  )
}

export function PerbandinganTab({ hasil }: { hasil: HasilSpk }) {
  return (
    <div className="grid gap-6">
      <Card className="grid gap-4">
        <h2 className="font-display text-2xl">{T.tabelJudul}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">Kode</th>
                <th className="py-2 pr-3 font-medium">Nama Kandidat</th>
                <th className="px-2 py-2 text-right font-medium">SAW (V / #)</th>
                <th className="px-2 py-2 text-right font-medium">WP (V / #)</th>
                <th className="px-2 py-2 text-right font-medium">AHP (V / #)</th>
                <th className="px-2 py-2 text-right font-medium">TOPSIS (V / #)</th>
                <th className="px-2 py-2 text-right font-medium">Sugeno (Skor / #)</th>
                <th className="px-2 py-2 text-right font-medium">Mamdani (Skor / #)</th>
                <th className="px-2 py-2 text-right font-medium">Rata-rata #</th>
                <th className="py-2 pl-3 text-right font-medium">Konsensus</th>
              </tr>
            </thead>
            <tbody>
              {hasil.konsensus.map((b) => (
                <tr key={b.kandidat.id} className="border-t border-line">
                  <td className="num py-2.5 pr-3 font-semibold">{b.kandidat.kode}</td>
                  <td className="py-2.5 pr-3">{b.kandidat.nama}</td>
                  {(['saw', 'wp', 'ahp', 'topsis'] as const).map((m) => (
                    <td key={m} className="num px-2 py-2.5 text-right">
                      {fmtAngka(b.metode[m].nilai, 4)} <span className="text-xs text-muted">(#{b.metode[m].peringkat})</span>
                    </td>
                  ))}
                  {(['sugeno', 'mamdani'] as const).map((m) => (
                    <td key={m} className="num px-2 py-2.5 text-right">
                      {fmtSkorFuzzy(b.metode[m].nilai)} <span className="text-xs text-muted">(#{b.metode[m].peringkat})</span>
                    </td>
                  ))}
                  <td className="num px-2 py-2.5 text-right font-semibold">{fmtAngka(b.rataRataPeringkat, 2)}</td>
                  <td className="num py-2.5 pl-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <span className="font-bold">#{b.peringkat}</span>
                      <Badge tone={b.status === 'Diterima' ? 'ok' : 'neutral'}>{b.status}</Badge>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <GrafikBatangSkor
          judul={T.grafikKlasik}
          baris={hasil.konsensus}
          seri={METODE_KLASIK}
          maksNilai={1}
          formatNilai={(v) => fmtAngka(v, 3)}
        />
        <GrafikBatangSkor
          judul={T.grafikFuzzy}
          baris={hasil.konsensus}
          seri={METODE_FUZZY}
          maksNilai={100}
          formatNilai={fmtSkorFuzzy}
        />
      </div>
    </div>
  )
}
