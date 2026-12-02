import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, Navigate } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import { buatPengaturanAwal, useHasil, type HasilTersimpan } from '@/data/hasil'
import { useData } from '@/data/store'
import { KODE_KRITERIA, jalankanSpk } from '@/engine'
import { BOBOT_TETAP } from '@/lib/kriteria'
import { S } from '@/lib/strings'
import { AnalisisTab } from './AnalisisTab'
import { BatasGalat } from './BatasGalat'
import { CetakHasil } from './CetakHasil'
import { FuzzyTab } from './FuzzyTab'
import { PerbandinganTab } from './PerbandinganTab'
import { RingkasanTab } from './RingkasanTab'
import { RincianMetodeTab } from './RincianMetodeTab'
import { TombolEkspor } from './TombolEkspor'

const T = S.hasil
type IdTab = 'ringkasan' | 'perbandingan' | 'rincian' | 'fuzzy' | 'analisis'
const TABS: readonly IdTab[] = ['ringkasan', 'perbandingan', 'rincian', 'fuzzy', 'analisis']

export function Hasil() {
  const { status, kandidat, kuotaLolos, namaBerkas, modelMamdani } = useData()
  const { tersimpan } = useHasil()

  const dataHasil = useMemo<HasilTersimpan | null>(() => {
    if (tersimpan) return tersimpan
    if (status !== 'siap' || kandidat.length === 0) return null
    const pengaturan = buatPengaturanAwal(kuotaLolos, modelMamdani)
    const hasil = jalankanSpk(kandidat, { kuotaLolos, modelMamdani })
    return {
      pengaturan,
      bobotAktif: { ...BOBOT_TETAP },
      hasil,
      dibuatPada: Date.now(),
    }
  }, [tersimpan, status, kandidat, kuotaLolos, modelMamdani])

  if (status !== 'siap' || kandidat.length === 0 || !dataHasil) {
    return <Navigate to="/" replace state={{ pesan: T.tanpaData }} />
  }

  return <IsiHasil tersimpan={dataHasil} kandidat={kandidat} namaBerkas={namaBerkas} />
}

function IsiHasil({
  tersimpan,
  kandidat,
  namaBerkas,
}: {
  tersimpan: HasilTersimpan
  kandidat: ReturnType<typeof useData>['kandidat']
  namaBerkas: string | null
}) {
  const [tab, setTab] = useState<IdTab>('ringkasan')
  const [cetak, setCetak] = useState(false)
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})

  useEffect(() => {
    const sebelum = () => flushSync(() => setCetak(true))
    const sesudah = () => setCetak(false)
    window.addEventListener('beforeprint', sebelum)
    window.addEventListener('afterprint', sesudah)
    return () => {
      window.removeEventListener('beforeprint', sebelum)
      window.removeEventListener('afterprint', sesudah)
    }
  }, [])

  const cetakSekarang = () => {
    flushSync(() => setCetak(true))
    window.print()
  }

  const onKeyTab = (e: KeyboardEvent, i: number) => {
    const ke =
      e.key === 'ArrowRight' ? (i + 1) % TABS.length
      : e.key === 'ArrowLeft' ? (i + TABS.length - 1) % TABS.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? TABS.length - 1
      : -1
    if (ke < 0) return
    e.preventDefault()
    setTab(TABS[ke])
    refs.current[TABS[ke]]?.focus()
  }

  const { pengaturan, bobotAktif, hasil } = tersimpan
  const ringkasBobot = KODE_KRITERIA.map((k) => `${k}: ${(bobotAktif[k] * 100).toFixed(0)}%`).join(' · ')

  return (
    <div className="grid gap-6 pt-8">
      {cetak && <CetakHasil tersimpan={tersimpan} />}

      <header className="grid gap-4 no-cetak">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{T.title}</h1>
            <p className="num mt-1 text-muted">
              {kandidat.length} {T.kandidat} · {T.kuota}: {hasil.kuotaLolos} {namaBerkas ? `· ${namaBerkas}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/pengaturan"
              className="inline-flex h-11 items-center gap-2 rounded-md border border-line bg-surface px-4 text-sm font-semibold transition-colors hover:border-accent"
            >
              <Pencil className="size-4" aria-hidden />{T.ubahPengaturan}
            </Link>
            <TombolEkspor tersimpan={tersimpan} onCetak={cetakSekarang} />
          </div>
        </div>

        <section
          aria-label={T.bobotAktif}
          className="num flex flex-wrap gap-x-6 gap-y-1 rounded-lg border border-line bg-surface p-4 text-sm"
        >
          <p>
            <span className="text-muted">{T.sumberBobot}: </span>
            <strong>{pengaturan.sumberBobot === 'ahp' ? T.sumberAhp : T.sumberTetap}</strong>
          </p>
          <p>
            <span className="text-muted">{T.bobotAktif}: </span>
            {ringkasBobot}
          </p>
        </section>
      </header>

      <div role="tablist" aria-label={T.tabLabel} className="no-cetak -mb-2 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((id, i) => (
          <button
            key={id}
            ref={(el) => { refs.current[id] = el }}
            type="button"
            role="tab"
            id={`tab-hasil-${id}`}
            aria-selected={tab === id}
            aria-controls="panel-hasil"
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            onKeyDown={(e) => onKeyTab(e, i)}
            className={`-mb-px h-11 shrink-0 border-b-2 px-4 text-sm font-semibold transition-colors duration-150 ${
              tab === id ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            {T.tab[id]}
          </button>
        ))}
      </div>

      <div key={tab} role="tabpanel" id="panel-hasil" aria-labelledby={`tab-hasil-${tab}`} tabIndex={0} className="tab-masuk no-cetak">
        <BatasGalat key={tab}>
          {tab === 'ringkasan' && <RingkasanTab hasil={hasil} />}
          {tab === 'perbandingan' && <PerbandinganTab hasil={hasil} />}
          {tab === 'rincian' && <RincianMetodeTab hasil={hasil} />}
          {tab === 'fuzzy' && <FuzzyTab hasil={hasil} />}
          {tab === 'analisis' && <AnalisisTab kandidat={kandidat} tersimpan={tersimpan} />}
        </BatasGalat>
      </div>
    </div>
  )
}
