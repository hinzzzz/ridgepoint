import { DatabaseBackup, Trash2 } from 'lucide-react'
import { Button, Card, useToast } from '@/components/ui'
import { useData } from '@/data/store'
import { S } from '@/lib/strings'

const T = S.data2

/** Tawaran memulihkan data kandidat terurai yang tersimpan di peramban (IndexedDB), lengkap dengan tombol hapus. */
export function PulihkanData() {
  const { status, tersimpan, pulihkan, hapusTersimpan } = useData()
  const toast = useToast()
  if (status !== 'kosong' || !tersimpan) return null
  const tanggal = new Date(tersimpan.disimpanPada).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <Card className="mb-4 grid gap-3" role="region" aria-label={T.tersimpanInfo}>
      <p className="flex items-center gap-2 font-semibold"><DatabaseBackup className="size-5 text-accent" aria-hidden />{T.tersimpanInfo}</p>
      <p className="num text-sm text-muted">{tersimpan.nama} · {tersimpan.jumlah} kandidat · kuota {tersimpan.kuotaLolos} · {tanggal}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => void pulihkan().then((ok) => toast(ok ? T.pulih : S.data.sampleFail, ok ? 'ok' : 'bad'))}>{T.pulihkan}</Button>
        <Button variant="ghost" onClick={() => void hapusTersimpan().then((ok) => toast(ok ? T.terhapus : S.ekspor.gagal, ok ? 'ok' : 'bad'))}><Trash2 className="size-4" aria-hidden />{T.hapusTersimpan}</Button>
      </div>
    </Card>
  )
}
