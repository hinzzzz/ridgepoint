import { useState } from 'react'
import { FileSpreadsheet, FileText, Printer } from 'lucide-react'
import { Button, useToast } from '@/components/ui'
import type { HasilTersimpan } from '@/data/hasil'
import { S } from '@/lib/strings'
import { susunEkspor } from './ekspor'

const T = S.ekspor

/** Ekspor CSV/XLSX dan cetak. Modul berkas dan pustaka Excel dimuat malas saat tombol ditekan. */
export function TombolEkspor({ tersimpan, jumlahData, onCetak }: { tersimpan: HasilTersimpan; jumlahData: number; onCetak: () => void }) {
  const toast = useToast()
  const [sibuk, setSibuk] = useState<'csv' | 'xlsx' | null>(null)

  const jalankan = async (jenis: 'csv' | 'xlsx') => {
    setSibuk(jenis)
    try {
      const tabel = susunEkspor(tersimpan.pref, tersimpan.hasil, jumlahData, tersimpan.dibuatPada)
      const m = await import('./eksporFile')
      if (jenis === 'csv') m.unduhCsv(tabel, Date.now())
      else await m.unduhXlsx(tabel, Date.now())
      toast(T.sukses, 'ok')
    } catch {
      toast(T.gagal, 'bad')
    } finally {
      setSibuk(null)
    }
  }

  return (
    <div role="group" aria-label={T.label} className="no-cetak flex flex-wrap gap-2">
      <Button variant="secondary" loading={sibuk === 'csv'} onClick={() => void jalankan('csv')}><FileText className="size-4" aria-hidden />{T.csv}</Button>
      <Button variant="secondary" loading={sibuk === 'xlsx'} onClick={() => void jalankan('xlsx')}><FileSpreadsheet className="size-4" aria-hidden />{T.xlsx}</Button>
      <Button variant="secondary" onClick={onCetak}><Printer className="size-4" aria-hidden />{T.cetak}</Button>
    </div>
  )
}
