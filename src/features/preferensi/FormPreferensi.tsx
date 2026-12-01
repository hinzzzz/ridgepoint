import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { Badge, Button, Card, Skeleton, useToast } from '@/components/ui'
import { useData } from '@/data/store'
import { useHasil } from '@/data/hasil'
import { jalankanPipeline } from '@/engine/pipeline'
import { NAMA_HARI } from '@/engine/types'
import { useMedia } from '@/lib/useMedia'
import { S } from '@/lib/strings'
import { BagianBobot, BagianHarga, BagianJarak, BagianLokasi, BagianWaktu } from './Bagian'
import { formatRp } from './harga'
import { ringkasanBobot } from './bobot'
import { usePreferensiForm, type PreferensiForm } from './usePreferensiForm'

// Leaflet cukup besar: dimuat hanya di halaman ini.
const PetaLokasi = lazy(() => import('./PetaLokasi'))
const T = S.pref

export function FormPreferensi() {
  const { places } = useData()
  const f = usePreferensiForm(places)
  const { simpan } = useHasil()
  const toast = useToast()
  const nav = useNavigate()
  const lebar = useMedia('(min-width: 1024px)')
  const [memuat, setMemuat] = useState(false)

  const cari = async () => {
    if (!f.pref || !f.lolos || memuat) return
    const pref = f.pref
    setMemuat(true)
    f.simpanSekarang()
    try {
      // Beri satu jeda agar status memuat sempat tampil; pipeline sendiri sinkron dan cepat.
      await new Promise((r) => setTimeout(r, 250))
      simpan(pref, jalankanPipeline(places, pref))
      nav('/hasil')
    } catch {
      toast(T.pratinjau.gagal, 'bad')
      setMemuat(false)
    }
  }

  const peta = (
    <Suspense fallback={<Skeleton className="h-72 w-full lg:h-96" />}>
      <PetaLokasi places={places} idLolos={f.idLolos} lokasi={f.lokasi.lokasi} sumber={f.lokasi.sumber} onPilih={(l) => f.pilihLokasi(l, 'peta')} />
    </Suspense>
  )
  const petaKartu = (
    <div className="grid gap-2">
      {peta}
      <p className="text-xs text-muted">{T.lokasi.legenda}</p>
    </div>
  )
  const aksi = <BarisAksi f={f} memuat={memuat} onCari={cari} />

  return (
    <div className="pt-8 pb-28 lg:pb-0">
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{T.title}</h1>
      <p className="mt-2 max-w-2xl text-muted">{T.lead}</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start">
        <div className="grid gap-6">
          <BagianLokasi f={f} />
          {!lebar && petaKartu}
          <BagianWaktu f={f} galat={f.galat} />
          <BagianHarga f={f} />
          <BagianJarak f={f} galat={f.galat} />
          <BagianBobot f={f} />
        </div>
        <aside aria-label="Peta dan ringkasan" className="grid gap-6 lg:sticky lg:top-6">
          {lebar && petaKartu}
          <Ringkasan f={f} />
          {lebar && <Card>{aksi}</Card>}
        </aside>
      </div>
      {!lebar && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-5 py-3 backdrop-blur" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          <div className="mx-auto max-w-6xl">{aksi}</div>
        </div>
      )}
    </div>
  )
}

function Ringkasan({ f }: { f: PreferensiForm }) {
  const { places } = useData()
  const { pref, form, lolos, saran } = f
  return (
    <Card role="region" aria-labelledby="h-pratinjau" className="grid gap-3">
      <h2 id="h-pratinjau" className="font-display text-2xl">{T.pratinjau.title}</h2>
      <div aria-live="polite" className="grid gap-2">
        {lolos === null ? (
          <p className="text-muted">{T.pratinjau.lengkapi}</p>
        ) : lolos > 0 ? (
          <p><span className="num font-display text-4xl font-semibold">{lolos}</span> <span className="text-muted">{T.pratinjau.lolos} ({T.pratinjau.dari} {places.length})</span></p>
        ) : (
          <div role="alert" className="grid gap-2 rounded-md border border-warn bg-warn/10 p-3 text-sm">
            <p className="flex items-center gap-2 font-semibold text-warn"><AlertTriangle className="size-4 shrink-0" aria-hidden />{T.pratinjau.nol}</p>
            <ul className="grid list-disc gap-1 pl-5">
              {saran.map((s) => <li key={s.kode}>{s.pesan}</li>)}
            </ul>
          </div>
        )}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted">Waktu</dt>
        <dd className="num">{NAMA_HARI[form.hari]}, {form.jamKunjungan}–{form.jamPulang}</dd>
        <dt className="text-muted">Harga</dt>
        <dd className="num">{formatRp(form.harga.min)} – {formatRp(form.harga.maks)}</dd>
        <dt className="text-muted">Jarak</dt>
        <dd className="num">{form.jarakSemua ? T.jarak.semua : `≤ ${form.jarakKm} km`}</dd>
      </dl>
      <p className="text-sm">{ringkasanBobot(form.bobot)}</p>
      {pref === null && <Badge tone="warn">Belum lengkap</Badge>}
    </Card>
  )
}

function BarisAksi({ f, memuat, onCari }: { f: PreferensiForm; memuat: boolean; onCari: () => void }) {
  const alasan = f.pref === null ? Object.values(f.galat)[0] : f.lolos === 0 ? T.pratinjau.nol : null
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center lg:grid-cols-1">
      <p className="text-sm text-muted" aria-live="polite">
        {alasan ?? (f.lolos !== null ? `${f.lolos} ${T.pratinjau.lolos}` : '')}
      </p>
      <Button type="button" onClick={onCari} loading={memuat} disabled={f.pref === null || f.lolos === 0} className="w-full sm:w-auto lg:w-full">
        {memuat ? T.pratinjau.mencari : T.pratinjau.cari}
      </Button>
    </div>
  )
}
