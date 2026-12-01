import { useState } from 'react'
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react'
import { Button, useToast } from '@/components/ui'
import type { HasilTersimpan } from '@/data/hasil'
import { S } from '@/lib/strings'
import { susunEkspor } from './ekspor'

const T = S.ekspor

export function TombolEkspor({
  tersimpan,
  onCetak,
}: {
  tersimpan: HasilTersimpan
  onCetak: () => void
}) {
  const [memuat, setMemuat] = useState<'csv' | 'xlsx' | null>(null)
  const toast = useToast()

  const ekspor = async (jenis: 'csv' | 'xlsx') => {
    setMemuat(jenis)
    try {
      const paket = susunEkspor(tersimpan)
      const mod = await import('./eksporFile')
      if (jenis === 'csv') mod.unduhCsv(paket, tersimpan.dibuatPada)
      else await mod.unduhXlsx(paket, tersimpan.dibuatPada)
      toast(T.sukses, 'ok')
    } catch {
      toast(T.gagal, 'bad')
    } finally {
      setMemuat(null)
    }
  }

  return (
    <div role="group" aria-label={T.label} className="flex flex-wrap gap-2">
      <Button type="button" variant="secondary" onClick={() => void ekspor('csv')} loading={memuat === 'csv'}>
        <FileText className="size-4" aria-hidden />{T.csv}
      </Button>
      <Button type="button" variant="secondary" onClick={() => void ekspor('xlsx')} loading={memuat === 'xlsx'}>
        <FileSpreadsheet className="size-4" aria-hidden />{T.xlsx}
      </Button>
      <Button type="button" variant="secondary" onClick={onCetak}>
        <Printer className="size-4" aria-hidden />{T.cetak}
      </Button>
      <span className="sr-only" aria-live="polite">{memuat ? T.menyiapkan : ''}</span>
      <Download className="sr-only" aria-hidden />
    </div>
  )
}
