import { useRef, useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, UploadCloud } from 'lucide-react'
import { Badge, Button, Card, Skeleton, useToast } from '@/components/ui'
import { useData } from '@/data/store'
import { ambilContoh, unduhTemplate } from '@/data/unduh'
import type { GalatBaris } from '@/data/validate'
import { cn } from '@/lib/cn'
import { S } from '@/lib/strings'

const BATAS_TAMPIL = 200
const rupiah = (n: number) => `Rp${new Intl.NumberFormat('id-ID').format(n)}`

function DaftarMasalah({ judul, items, ringkas }: { judul: string; items: GalatBaris[]; ringkas?: string }) {
  const tampil = items.slice(0, BATAS_TAMPIL)
  return (
    <details className="rounded-md border border-line bg-surface">
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">{judul} ({items.length})</summary>
      <div className="max-h-72 overflow-auto border-t border-line">
        {ringkas && <p className="px-4 pt-3 text-sm text-muted">{ringkas}</p>}
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr><th className="px-4 py-2 font-medium">{S.data.colRow}</th><th className="px-2 py-2 font-medium">{S.data.colCol}</th><th className="px-4 py-2 font-medium">{S.data.colReason}</th></tr></thead>
          <tbody>
            {tampil.map((g, i) => (
              <tr key={i} className="border-t border-line align-top">
                <td className="num px-4 py-2">{g.baris}</td><td className="px-2 py-2 font-mono text-xs">{g.kolom}</td><td className="px-4 py-2">{g.alasan}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length > BATAS_TAMPIL && <p className="px-4 py-3 text-sm text-muted">{S.data.capped} {items.length}.</p>}
      </div>
    </details>
  )
}

export function Dropzone() {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const toast = useToast()
  const { status, namaBerkas, laporan, pesanGalat, muat, reset } = useData()

  const pilih = (f: File | undefined) => { if (f) void muat(f) }
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); pilih(e.dataTransfer.files[0]) }
  const template = () => unduhTemplate().catch(() => toast(S.data.templateFail, 'bad'))
  const contoh = () => ambilContoh().then(muat).catch(() => toast(S.data.sampleFail, 'bad'))

  const picker = <input ref={input} type="file" accept=".xlsx" className="sr-only" aria-label={S.drop.pick} tabIndex={-1}
    onChange={(e) => { pilih(e.target.files?.[0]); e.target.value = '' }} />

  if (status === 'memuat') {
    return (
      <Card className="grid gap-3" aria-busy="true">
        <p className="flex items-center gap-2 font-semibold"><FileSpreadsheet className="size-5 text-accent" aria-hidden />{S.data.loading}: {namaBerkas}</p>
        <Skeleton className="h-6 w-2/3" /><Skeleton className="h-6 w-1/2" />
      </Card>
    )
  }

  if (status === 'siap' && laporan) {
    const r = laporan.rentangHarga
    const masalah = laporan.galat
    return (
      <Card className="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-5 text-ok" aria-hidden />{S.data.ready}<span className="font-normal text-muted">· {namaBerkas}</span></p>
          <Button variant="ghost" onClick={reset}>{S.data.change}</Button>
        </div>
        <dl className="grid gap-4 sm:grid-cols-3">
          <div><dt className="text-sm text-muted">{S.data.places}</dt><dd className="num font-display text-3xl">{laporan.places.length}</dd></div>
          <div><dt className="text-sm text-muted">{S.data.priceRange}</dt><dd className="num text-lg font-semibold">{r ? `${rupiah(r.min)} – ${rupiah(r.maks)}` : '–'}</dd></div>
          <div><dt className="text-sm text-muted">{S.data.problems}</dt><dd className="mt-1">{laporan.barisBermasalah > 0 ? <Badge tone="warn">{laporan.barisBermasalah} dari {laporan.totalBaris}</Badge> : <Badge tone="ok">{S.data.none}</Badge>}</dd></div>
        </dl>
        {masalah.length > 0 && <DaftarMasalah judul={S.data.showProblems} items={masalah} ringkas={S.data.skipped} />}
        {laporan.peringatan.length > 0 && <DaftarMasalah judul={S.data.warnings} items={laporan.peringatan} />}
        <div><Link to="/preferensi" className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:opacity-90">{S.data.next}</Link></div>
      </Card>
    )
  }

  return (
    <div className="grid gap-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cn('grid justify-items-center gap-3 rounded-lg border-2 border-dashed p-10 text-center transition-colors', over ? 'border-accent bg-line/40' : 'border-line bg-surface')}
      >
        <UploadCloud className="size-8 text-accent" aria-hidden />
        <p className="font-semibold">{S.drop.title}</p>
        <p className="text-sm text-muted">{S.drop.hint}</p>
        {picker}
        <Button variant="secondary" onClick={() => input.current?.click()}>{S.drop.pick}</Button>
      </div>
      {status === 'galat' && (
        <div role="alert" className="grid gap-3 rounded-lg border border-bad bg-bad/10 p-4">
          <p className="flex items-center gap-2 font-semibold text-bad"><AlertTriangle className="size-5" aria-hidden />{S.data.errTitle}{namaBerkas ? <span className="font-normal">· {namaBerkas}</span> : null}</p>
          <p className="text-sm">{pesanGalat}</p>
          {laporan && laporan.galat.length > 0 && <DaftarMasalah judul={S.data.showProblems} items={laporan.galat} />}
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="ghost" onClick={template}><Download className="size-4" aria-hidden />{S.data.template}</Button>
        <Button variant="ghost" onClick={contoh}><FileSpreadsheet className="size-4" aria-hidden />{S.data.sample}</Button>
      </div>
    </div>
  )
}
