import { useDeferredValue, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Minus, RotateCcw } from 'lucide-react'
import { Badge, Button, Card, Slider } from '@/components/ui'
import type { HasilPipeline } from '@/engine/pipeline'
import { VARIABEL, type Bobot, type Place, type Preferensi } from '@/engine/types'
import { cn } from '@/lib/cn'
import { S } from '@/lib/strings'
import { BOBOT_MAKS, BOBOT_MIN, LABEL_VARIABEL, totalBobot, ubahBobot } from '../preferensi/bobot'
import { GrafikDistribusi, GrafikKontribusi } from './grafik'
import { bandingkanPeringkat, cekStabil, distribusiSkor, formatSkor, kontribusiKriteria, peringkatDenganBobot, statSkor } from './logika'

const T = S.hasil.analisis
const BARIS_TAMPIL = 15

function Sensitivitas({ places, pref, hasil }: { places: readonly Place[]; pref: Preferensi; hasil: HasilPipeline }) {
  const [bobot, setBobot] = useState<Bobot>(pref.bobot)
  const tunda = useDeferredValue(bobot)
  const stabil = useMemo(() => cekStabil(places, pref, hasil.peringkat), [places, pref, hasil])
  const baru = useMemo(() => peringkatDenganBobot(places, pref, tunda), [places, pref, tunda])
  const ubah = useMemo(() => bandingkanPeringkat(hasil.peringkat, baru), [hasil, baru])
  const naik = [...ubah.values()].filter((p) => p.selisih > 0).length
  const turun = [...ubah.values()].filter((p) => p.selisih < 0).length
  const nama = (id: number) => hasil.peringkat.find((t) => t.place.id === id)?.place.nama ?? String(id)
  const asli = JSON.stringify(bobot) === JSON.stringify(pref.bobot)

  return (
    <Card className="grid gap-5">
      <div>
        <h2 className="font-display text-2xl font-semibold">{T.sens.title}</h2>
        <p className="mt-1 text-sm text-muted">{T.sens.lead}</p>
      </div>

      <div role="status" className={cn('grid gap-1 rounded-lg border p-3 text-sm', stabil.stabil ? 'border-ok' : 'border-warn')}>
        <p><Badge tone={stabil.stabil ? 'ok' : 'warn'}>{stabil.stabil ? T.sens.stabil : T.sens.tidakStabil}</Badge></p>
        {stabil.stabil
          ? <p>{T.sens.stabilKet}</p>
          : <><p>{T.sens.tidakKet}</p><ul className="list-disc pl-5">{stabil.skenario.filter((s) => !s.sama).map((s) => <li key={s.label}>{s.label}: {s.teratas.map(nama).join(', ')}</li>)}</ul></>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {VARIABEL.map((v) => (
          <Slider key={v} label={LABEL_VARIABEL[v]} value={bobot[v]} min={BOBOT_MIN} max={BOBOT_MAKS} suffix="%" onChange={(x) => setBobot((b) => ubahBobot(b, v, x))} />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="num text-sm text-muted">{T.sens.total}: <b className="text-fg">{totalBobot(bobot)}</b></p>
        <Button variant="secondary" disabled={asli} onClick={() => setBobot(pref.bobot)}><RotateCcw className="size-4" aria-hidden />{T.sens.reset}</Button>
      </div>

      <p aria-live="polite" className="num text-sm"><b>{naik}</b> / <b>{turun}</b> {T.sens.ringkas}</p>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[34rem] border-collapse text-sm">
          <caption className="sr-only">{T.sens.title}</caption>
          <thead>
            <tr className="border-b border-line text-left">
              <th scope="col" className="p-3">{T.sens.kolBaru}</th><th scope="col" className="p-3">{S.hasil.tabel.kolom.nama}</th>
              <th scope="col" className="p-3 text-right">{T.sens.kolSkor}</th><th scope="col" className="p-3 text-right">{T.sens.kolAwal}</th><th scope="col" className="p-3">{T.sens.kolUbah}</th>
            </tr>
          </thead>
          <tbody>
            {baru.slice(0, BARIS_TAMPIL).map((t) => {
              const p = ubah.get(t.place.id)
              const d = p?.selisih ?? 0
              return (
                <tr key={t.place.id} className="border-t border-line">
                  <td className="num p-3 font-bold">{t.peringkat}</td>
                  <th scope="row" className="p-3 text-left font-medium">{t.place.nama}</th>
                  <td className="num p-3 text-right">{formatSkor(t.rincian.skor)}</td>
                  <td className="num p-3 text-right">{p?.awal ?? '–'}</td>
                  <td className="p-3">
                    {d > 0 && <span className="inline-flex items-center gap-1 font-semibold text-ok"><ArrowUp className="size-4" aria-hidden />{T.sens.naik} {d}</span>}
                    {d < 0 && <span className="inline-flex items-center gap-1 font-semibold text-bad"><ArrowDown className="size-4" aria-hidden />{T.sens.turun} {-d}</span>}
                    {d === 0 && <span className="inline-flex items-center gap-1 text-muted"><Minus className="size-4" aria-hidden />{T.sens.tetap}</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {baru.length > BARIS_TAMPIL && <p className="num text-xs text-muted">{T.sens.tampil} {baru.length}</p>}
    </Card>
  )
}

export default function AnalisisTab({ places, pref, hasil }: { places: readonly Place[]; pref: Preferensi; hasil: HasilPipeline }) {
  const top = hasil.peringkat.slice(0, 3)
  const skor = useMemo(() => hasil.peringkat.map((t) => t.rincian.skor), [hasil])
  const bins = useMemo(() => distribusiSkor(skor), [skor])
  const st = useMemo(() => statSkor(skor), [skor])
  return (
    <div className="grid gap-6">
      <Card className="grid gap-3">
        <h2 className="font-display text-2xl font-semibold">{T.kontribusi.title}</h2>
        <p className="text-sm text-muted">{T.kontribusi.note}</p>
        <GrafikKontribusi baris={top.map((t) => ({ nama: t.place.nama, peringkat: t.peringkat, items: kontribusiKriteria(t.rincian, pref.bobot) }))} />
      </Card>
      <Card className="grid gap-3">
        <h2 className="font-display text-2xl font-semibold">{T.distribusi.title}</h2>
        {st && (
          <dl className="num flex flex-wrap gap-x-6 gap-y-1 text-sm">
            {([['maks', st.maks], ['median', st.median], ['rata', st.rata], ['min', st.min]] as const).map(([k, v]) => <div key={k}><dt className="inline text-muted">{T.distribusi[k]}: </dt><dd className="inline font-semibold">{formatSkor(v)}</dd></div>)}
          </dl>
        )}
        <GrafikDistribusi bins={bins} />
      </Card>
      <Sensitivitas places={places} pref={pref} hasil={hasil} />
    </div>
  )
}
