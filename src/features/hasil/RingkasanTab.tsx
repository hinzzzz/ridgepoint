import { lazy, Suspense, useEffect, useState } from 'react'
import { Skeleton } from '@/components/ui'
import type { HasilPipeline } from '@/engine/pipeline'
import type { Preferensi } from '@/engine/types'
import { cn } from '@/lib/cn'
import { S } from '@/lib/strings'
import { useMedia } from '@/lib/useMedia'
import { BatasGalat } from './BatasGalat'
import { BottomSheet } from './BottomSheet'
import { DetailTempat, KartuHasil } from './Kartu'
import { bandingkanTeratas } from './logika'

// Leaflet dimuat malas: hanya saat tab Ringkasan dibuka.
const PetaHasil = lazy(() => import('./PetaHasil'))
const T = S.hasil
const LANGKAH = 50

interface Props { pref: Preferensi; hasil: HasilPipeline; terpilih: number | null; setTerpilih: (id: number | null) => void; onRincian: (id: number) => void }

function Banding({ hasil, pref, onPilih }: { hasil: HasilPipeline; pref: Preferensi; onPilih: (id: number) => void }) {
  const top = hasil.peringkat.slice(0, 3)
  const baris = bandingkanTeratas(top, pref)
  return (
    <section aria-labelledby="banding-judul" className="grid gap-3">
      <h2 id="banding-judul" className="font-display text-2xl font-semibold">{T.banding.title}</h2>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[34rem] border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className="w-36 p-3 text-left text-xs font-medium text-muted">Kriteria</th>
              {top.map((t) => (
                <th key={t.place.id} scope="col" className="p-3 text-left align-top">
                  <button type="button" onClick={() => onPilih(t.place.id)} title={T.banding.lihat} className="flex min-h-11 items-start gap-2 text-left font-semibold underline-offset-4 hover:underline">
                    <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-on-primary">{t.peringkat}</span>{t.place.nama}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.kunci} className="border-t border-line">
                <th scope="row" className="p-3 text-left font-medium text-muted">{b.label}</th>
                {b.nilai.map((n, i) => (
                  <td key={i} className={cn('num p-3', b.terbaik.includes(i) && 'font-bold')}>
                    {n}{b.terbaik.includes(i) && <><span aria-hidden> ✓</span><span className="sr-only"> ({T.banding.terbaik})</span></>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function RingkasanTab({ pref, hasil, terpilih, setTerpilih, onRincian }: Props) {
  const lebar = useMedia('(min-width: 1024px)')
  const [tampil, setTampil] = useState(LANGKAH)
  const [dorong, setDorong] = useState(0)
  const data = hasil.peringkat
  const dipilih = data.find((t) => t.place.id === terpilih) ?? null

  const pilih = (id: number) => {
    const t = data.find((x) => x.place.id === id)
    if (t && t.peringkat > tampil) setTampil(Math.ceil(t.peringkat / LANGKAH) * LANGKAH)
    setTerpilih(id)
    setDorong((n) => n + 1)
  }
  useEffect(() => {
    if (terpilih === null) return
    document.getElementById(`kartu-${terpilih}`)?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [terpilih, tampil])

  const panel = (
    <div className="grid gap-3">
      {dipilih && <DetailTempat t={dipilih} pref={pref} onTutup={() => setTerpilih(null)} onRincian={onRincian} />}
      <h2 className="font-display text-xl font-semibold">{T.daftar.title} <span className="num text-sm font-normal text-muted">({data.length})</span></h2>
      <ol className="grid gap-2">
        {data.slice(0, tampil).map((t) => <KartuHasil key={t.place.id} t={t} pref={pref} aktif={t.place.id === terpilih} onPilih={pilih} />)}
      </ol>
      {tampil < data.length && <button type="button" onClick={() => setTampil((n) => n + LANGKAH)} className="h-11 rounded-md border border-line text-sm font-semibold hover:border-accent">{T.daftar.lagi}</button>}
    </div>
  )

  const peta = (
    <BatasGalat pesan={T.peta.gagal}>
      <Suspense fallback={<Skeleton className="h-full min-h-[18rem] w-full" />}>
        <PetaHasil hasil={data} lokasi={pref.lokasi} terpilih={terpilih} onPilih={pilih} />
      </Suspense>
    </BatasGalat>
  )

  return (
    <div className="grid gap-8">
      <Banding hasil={hasil} pref={pref} onPilih={pilih} />
      {lebar ? (
        <div className="grid grid-cols-[minmax(0,1fr)_26rem] items-start gap-4">
          <div className="sticky top-4 h-[calc(100dvh-2rem)] max-h-[48rem] min-h-[28rem]">{peta}</div>
          <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto pr-1">{panel}</div>
        </div>
      ) : (
        <>
          <div className="h-[60dvh] min-h-[18rem]">{peta}</div>
          <div className="h-24" aria-hidden />
          <BottomSheet judul={T.daftar.title} dorong={dorong}>{panel}</BottomSheet>
        </>
      )}
    </div>
  )
}
