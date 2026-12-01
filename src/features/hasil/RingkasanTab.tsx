import { Badge, Card } from '@/components/ui'
import type { HasilSpk } from '@/engine'
import { S } from '@/lib/strings'
import { DAFTAR_METODE, LABEL_METODE, fmtAngka } from './logika'

const T = S.hasil.ringkasan

export function RingkasanTab({ hasil }: { hasil: HasilSpk }) {
  return (
    <section aria-labelledby="h-nominasi" className="grid gap-4">
      <h2 id="h-nominasi" className="font-display text-2xl">{T.judul}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {hasil.konsensus.map((b) => (
          <Card
            key={b.kandidat.id}
            className={`grid gap-3 ${b.status === 'Diterima' ? 'border-ok' : ''}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`num grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
                    b.status === 'Diterima'
                      ? 'bg-ok text-bg'
                      : 'bg-primary text-on-primary'
                  }`}
                >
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

            <div className="grid gap-1.5 border-t border-line pt-2 text-xs">
              <p className="num text-muted">
                Rata-rata peringkat: <strong className="text-fg">{fmtAngka(b.rataRataPeringkat, 2)}</strong>
              </p>
              <ul className="num flex flex-wrap gap-x-2.5 gap-y-0.5 text-muted">
                {DAFTAR_METODE.map((m) => (
                  <li key={m}>{LABEL_METODE[m].replace('Fuzzy ', '')} <strong className="text-fg">#{b.metode[m].peringkat}</strong></li>
                ))}
              </ul>
            </div>
          </Card>
        ))}
      </div>
    </section>
  )
}
