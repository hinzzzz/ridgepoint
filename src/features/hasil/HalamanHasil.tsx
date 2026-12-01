import { lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, Navigate } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import { EmptyState, Skeleton } from '@/components/ui'
import { useData } from '@/data/store'
import { useHasil, type HasilTersimpan } from '@/data/hasil'
import type { Place } from '@/engine/types'
import { S } from '@/lib/strings'
import { saranNol } from '../preferensi/diagnosis'
import { ringkasanBobot } from '../preferensi/bobot'
import { BatasGalat } from './BatasGalat'
import { ringkasanPref } from './logika'
import { CetakHasil } from './CetakHasil'
import { TombolEkspor } from './TombolEkspor'

const RingkasanTab = lazy(() => import('./RingkasanTab'))
const SemuaHasilTab = lazy(() => import('./SemuaHasilTab'))
const FuzzyTab = lazy(() => import('./FuzzyTab'))
const AnalisisTab = lazy(() => import('./AnalisisTab'))
const T = S.hasil

type IdTab = 'ringkasan' | 'semua' | 'fuzzy' | 'analisis'
const TABS: IdTab[] = ['ringkasan', 'semua', 'fuzzy', 'analisis']

const Memuat = () => <div className="grid gap-4" aria-busy="true" aria-label={T.memuat}><Skeleton className="h-8 w-1/2" /><Skeleton className="h-64 w-full" /><Skeleton className="h-32 w-full" /></div>

/** Rute /hasil dijaga: tanpa hasil, arahkan ke Preferensi. */
export function Hasil() {
  const { tersimpan } = useHasil()
  const { places } = useData()
  if (!tersimpan) return <Navigate to="/preferensi" replace />
  return <IsiHasil tersimpan={tersimpan} places={places} />
}

function IsiHasil({ tersimpan, places }: { tersimpan: HasilTersimpan; places: readonly Place[] }) {
  const { pref, hasil, dibuatPada } = tersimpan
  const [tab, setTab] = useState<IdTab>('ringkasan')
  const [terpilih, setTerpilih] = useState<number | null>(null)
  const [idFuzzy, setIdFuzzy] = useState<number | null>(null)
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  const ring = ringkasanPref(pref)
  const [cetak, setCetak] = useState(false)

  // Isi cetak hanya dirender saat mencetak (tombol Cetak atau Ctrl+P), agar ribuan baris tidak membebani layar biasa.
  useEffect(() => {
    const sebelum = () => flushSync(() => setCetak(true))
    const sesudah = () => setCetak(false)
    window.addEventListener('beforeprint', sebelum)
    window.addEventListener('afterprint', sesudah)
    return () => { window.removeEventListener('beforeprint', sebelum); window.removeEventListener('afterprint', sesudah) }
  }, [])
  const cetakSekarang = () => { flushSync(() => setCetak(true)); window.print() }

  const lihatHitungan = (id: number) => { setIdFuzzy(id); setTab('fuzzy'); window.scrollTo({ top: 0 }) }
  const tombol = (e: KeyboardEvent, i: number) => {
    const ke = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + TABS.length - 1) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : -1
    if (ke < 0) return
    e.preventDefault()
    setTab(TABS[ke])
    refs.current[TABS[ke]]?.focus()
  }

  const ubah = <Link to="/preferensi" className="inline-flex h-11 items-center gap-2 rounded-md border border-line bg-surface px-5 text-sm font-semibold transition-colors duration-150 hover:border-accent"><Pencil className="size-4" aria-hidden />{T.ubah}</Link>

  if (hasil.peringkat.length === 0) {
    const saran = saranNol(places, pref)
    return (
      <div className="pt-8">
        <EmptyState title={T.kosong.title} body={`${T.kosong.body}${saran[0] ? ` ${saran[0].pesan}` : ''}`} action={ubah} />
      </div>
    )
  }

  return (
    <div className="grid gap-6 pt-8">
      {cetak && <CetakHasil tersimpan={tersimpan} jumlahData={places.length} />}
      <header className="grid gap-4 no-cetak">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{T.title}</h1>
            <p className="num mt-1 text-muted">{hasil.peringkat.length} {T.jumlah} {places.length} · {T.dihitungPada} {new Date(dibuatPada).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>
          </div>
          <div className="no-cetak flex flex-wrap items-center gap-2">{ubah}<TombolEkspor tersimpan={tersimpan} jumlahData={places.length} onCetak={cetakSekarang} /></div>
        </div>
        <section aria-label={T.ringkasanPref} className="num grid gap-x-6 gap-y-1 rounded-lg border border-line bg-surface p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <p><span className="text-muted">{T.lokasi}: </span>{pref.lokasi.lat.toFixed(4)}, {pref.lokasi.lng.toFixed(4)}</p>
          <p><span className="text-muted">{T.waktu}: </span>{ring.waktu}</p>
          <p><span className="text-muted">{T.harga}: </span>{ring.harga}</p>
          <p><span className="text-muted">{T.jarak}: </span>{ring.jarak}</p>
          <p className="sm:col-span-2 lg:col-span-4"><span className="text-muted">{T.bobot}: </span>{ringkasanBobot(pref.bobot)}</p>
        </section>
      </header>

      <div role="tablist" aria-label={T.tabLabel} className="no-cetak -mb-2 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((id, i) => (
          <button
            key={id} ref={(el) => { refs.current[id] = el }} type="button" role="tab" id={`tab-hasil-${id}`} aria-selected={tab === id} aria-controls="panel-hasil" tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)} onKeyDown={(e) => tombol(e, i)}
            className={`-mb-px h-11 shrink-0 border-b-2 px-4 text-sm font-semibold transition-colors duration-150 ${tab === id ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'}`}
          >{T.tab[id]}</button>
        ))}
      </div>

      <div key={tab} role="tabpanel" id="panel-hasil" aria-labelledby={`tab-hasil-${tab}`} tabIndex={0} className="tab-masuk no-cetak">
        <BatasGalat key={tab}>
          <Suspense fallback={<Memuat />}>
            {tab === 'ringkasan' && <RingkasanTab pref={pref} hasil={hasil} terpilih={terpilih} setTerpilih={setTerpilih} onRincian={lihatHitungan} />}
            {tab === 'semua' && <SemuaHasilTab pref={pref} hasil={hasil} onRincian={lihatHitungan} />}
            {tab === 'fuzzy' && <FuzzyTab pref={pref} hasil={hasil} id={idFuzzy ?? hasil.peringkat[0].place.id} setId={setIdFuzzy} />}
            {tab === 'analisis' && <AnalisisTab places={places} pref={pref} hasil={hasil} />}
          </Suspense>
        </BatasGalat>
      </div>
    </div>
  )
}
