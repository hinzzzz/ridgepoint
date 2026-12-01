import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button, Select } from '@/components/ui'
import type { HasilPipeline } from '@/engine/pipeline'
import { VARIABEL, type Preferensi } from '@/engine/types'
import { cn } from '@/lib/cn'
import { S } from '@/lib/strings'
import { LABEL_VARIABEL } from '../preferensi/bobot'
import { GrafikKeanggotaan } from './GrafikKeanggotaan'
import { formatAngka, formatSkor, langkahFuzzy } from './logika'

const T = S.hasil.fuzzy
const n4 = (x: number) => formatAngka(x, 4)

export default function FuzzyTab({ pref, hasil, id, setId }: { pref: Preferensi; hasil: HasilPipeline; id: number | null; setId: (id: number) => void }) {
  const data = hasil.peringkat
  const idx = Math.max(0, data.findIndex((t) => t.place.id === id))
  const t = data[idx]
  const l = langkahFuzzy(t, pref, hasil.jarakMaksEfektifKm)
  const pindah = (d: number) => { const x = data[idx + d]; if (x) setId(x.place.id) }

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <Select label={T.pilih} value={t.place.id} onChange={(e) => setId(Number(e.target.value))}>
            {data.map((x) => <option key={x.place.id} value={x.place.id}>{`#${x.peringkat} ${x.place.nama} (${formatSkor(x.rincian.skor)})`}</option>)}
          </Select>
        </div>
        <Button variant="secondary" disabled={idx <= 0} onClick={() => pindah(-1)} aria-label={T.sebelumnya}><ChevronLeft className="size-4" aria-hidden /></Button>
        <Button variant="secondary" disabled={idx >= data.length - 1} onClick={() => pindah(1)} aria-label={T.berikutnya}><ChevronRight className="size-4" aria-hidden /></Button>
      </div>
      <p className="-mt-4 text-xs text-muted">{T.catatan}</p>

      <section aria-labelledby="f1" className="grid gap-3">
        <h2 id="f1" className="font-display text-2xl font-semibold">{T.l1}</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {l.mentah.map((m) => <div key={m.kunci} className="rounded-lg border border-line bg-surface p-3"><dt className="text-xs text-muted">{m.label}</dt><dd className="num font-semibold">{m.teks}</dd></div>)}
        </dl>
      </section>

      <section aria-labelledby="f2" className="grid gap-3">
        <h2 id="f2" className="font-display text-2xl font-semibold">{T.l2}</h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {l.grafik.map((g) => <GrafikKeanggotaan key={g.id} g={g} />)}
          <div className="rounded-lg border border-line p-3 text-sm">
            <h3 className="font-semibold">{T.pop}</h3>
            <p className="num mt-2">BAIK = min(BAGUS {n4(l.grafik[3].derajat[0])}, BANYAK {n4(l.grafik[4].derajat[0])}) = <b>{n4(l.popularitas.baik)}</b></p>
            <p className="num mt-1">BURUK = max(BURUK {n4(l.grafik[3].derajat[1])}, SEDIKIT {n4(l.grafik[4].derajat[1])}) = <b>{n4(l.popularitas.buruk)}</b></p>
          </div>
        </div>
      </section>

      <section aria-labelledby="f3" className="grid gap-3">
        <h2 id="f3" className="font-display text-2xl font-semibold">{T.l3}</h2>
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="num w-full min-w-[52rem] border-collapse text-sm">
            <caption className="sr-only">{T.l3}</caption>
            <thead>
              <tr className="border-b border-line text-left">
                <th scope="col" className="p-3">{T.kolAturan}</th>
                {VARIABEL.map((v) => <th key={v} scope="col" className="p-3">{LABEL_VARIABEL[v]}</th>)}
                <th scope="col" className="p-3">{T.kolKonsekuen}</th>
                <th scope="col" className="p-3 text-right">{T.kolAlpha}</th>
                <th scope="col" className="p-3 text-right">{T.kolZ}</th>
                <th scope="col" className="p-3 text-right">{T.kolAz}</th>
              </tr>
            </thead>
            <tbody>
              {l.aturan.map((a) => (
                <tr key={a.id} title={a.alpha === 0 ? T.mati : undefined} className={cn('border-t border-line', a.alpha === 0 && 'text-muted')}>
                  <th scope="row" className="p-3 text-left font-semibold">R{a.id}</th>
                  {VARIABEL.map((v) => (
                    <td key={v} className="p-3">
                      <span className={a.kondisi[v] === 'BAIK' ? 'font-semibold' : ''}>{a.kondisi[v] === 'BAIK' ? T.baik : T.buruk}</span> <span className="text-muted">({n4(a.mu[v])})</span>
                    </td>
                  ))}
                  <td className="p-3">{a.konsekuen}</td>
                  <td className="p-3 text-right font-semibold">{n4(a.alpha)}</td>
                  <td className="p-3 text-right">{n4(a.z)}</td>
                  <td className="p-3 text-right">{n4(a.alphaZ)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-line font-bold">
                <th scope="row" colSpan={6} className="p-3 text-left">{T.jumlah}</th>
                <td className="p-3 text-right">{n4(l.sumAlpha)}</td>
                <td className="p-3" />
                <td className="p-3 text-right">{n4(l.sumAlphaZ)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section aria-labelledby="f4" className="grid gap-3">
        <h2 id="f4" className="font-display text-2xl font-semibold">{T.l4}</h2>
        <div className="num grid gap-2 rounded-lg border border-line bg-surface p-5">
          <p>z* = Σ(α × z) / Σα = {n4(l.sumAlphaZ)} / {n4(l.sumAlpha)} = <b>{formatAngka(l.zStar, 6)}</b></p>
          <p>Skor = z* × 100 = <b className="text-2xl">{formatSkor(l.skor)}</b></p>
          {l.netral && <p role="note" className="text-sm text-warn">{T.netral}</p>}
        </div>
      </section>
    </div>
  )
}
