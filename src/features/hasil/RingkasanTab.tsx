import { Info } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import type { HasilSpk } from '@/engine'
import { S } from '@/lib/strings'
import { DAFTAR_METODE, LABEL_METODE, deteksiBedaUrutan, fmtAngka } from './logika'

const T = S.hasil.ringkasan

export function RingkasanTab({ hasil }: { hasil: HasilSpk }) {
  const top3 = hasil.konsensus.slice(0, 3)
  const beda = deteksiBedaUrutan(hasil)

  return (
    <div className="grid gap-6">
      <section aria-labelledby="h-top3" className="grid gap-3">
        <h2 id="h-top3" className="font-display text-2xl">{T.top3}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {top3.map((b) => (
            <Card key={b.kandidat.id} className="grid gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary">
                    {b.peringkat}
                  </span>
                  <div>
                    <p className="font-semibold leading-tight">{b.kandidat.nama}</p>
                    <p className="num text-xs text-muted">{b.kandidat.kode}</p>
                  </div>
                </div>
                <Badge tone={b.status === 'Diterima' ? 'ok' : 'neutral'}>{b.status}</Badge>
              </div>
              <dl className="num grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted">
                <div><dt className="inline">IPK: </dt><dd className="inline font-semibold text-fg">{b.kandidat.ipk.toFixed(2).replace('.', ',')}</dd></div>
                <div><dt className="inline">Tes: </dt><dd className="inline font-semibold text-fg">{b.kandidat.nilaiTesTeknis}</dd></div>
                <div><dt className="inline">Micro: </dt><dd className="inline font-semibold text-fg">{b.kandidat.nilaiMicroteaching}</dd></div>
                <div><dt className="inline">SKS: </dt><dd className="inline font-semibold text-fg">{b.kandidat.bebanSks}</dd></div>
              </dl>
              <p className="num border-t border-line pt-2 text-xs text-muted">
                Rata-rata peringkat: <strong className="text-fg">{fmtAngka(b.rataRataPeringkat, 2)}</strong>
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-beda" className="rounded-lg border border-line bg-surface p-4">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
          <div className="grid gap-2 text-sm">
            <h2 id="h-beda" className="font-semibold">{T.bedaUrutanJudul}</h2>
            {beda.samaSemua ? (
              <p className="text-muted">{T.semuaSama}</p>
            ) : (
              <>
                <p className="text-muted">{T.bedaUrutanKet}</p>
                <ul className="num flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                  {beda.urutanPerMetode.map((m) => (
                    <li key={m.id}>
                      <strong className={m.samaDenganKonsensus ? 'text-fg' : 'text-warn'}>{m.label}:</strong>{' '}
                      {m.kodeUrutan.join(' → ')}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </section>

      <Card className="grid gap-4">
        <h2 className="font-display text-2xl">{T.tabelJudul}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">Peringkat</th>
                <th className="py-2 pr-3 font-medium">Kode</th>
                <th className="py-2 pr-3 font-medium">Nama Kandidat</th>
                {DAFTAR_METODE.map((m) => (
                  <th key={m} className="px-2 py-2 text-center font-medium">{LABEL_METODE[m]}</th>
                ))}
                <th className="px-2 py-2 text-right font-medium">Rata-rata</th>
                <th className="py-2 pl-3 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {hasil.konsensus.map((b) => (
                <tr key={b.kandidat.id} className="border-t border-line">
                  <td className="num py-2.5 pr-3 font-bold">#{b.peringkat}</td>
                  <td className="num py-2.5 pr-3 font-semibold">{b.kandidat.kode}</td>
                  <td className="py-2.5 pr-3">{b.kandidat.nama}</td>
                  {DAFTAR_METODE.map((m) => (
                    <td key={m} className="num px-2 py-2.5 text-center">#{b.metode[m].peringkat}</td>
                  ))}
                  <td className="num px-2 py-2.5 text-right font-semibold">{fmtAngka(b.rataRataPeringkat, 2)}</td>
                  <td className="py-2.5 pl-3 text-right">
                    <Badge tone={b.status === 'Diterima' ? 'ok' : 'neutral'}>{b.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
