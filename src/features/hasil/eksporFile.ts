import type { Sheet } from 'write-excel-file/browser'
import { keCsv, namaBerkas, type PaketEkspor } from './ekspor'

const tebal = (v: string) => ({ value: v, fontWeight: 'bold' as const })

export function unduhBlob(blob: Blob, nama: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nama
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function unduhCsv(paket: PaketEkspor, waktu: number): void {
  unduhBlob(new Blob([keCsv(paket)], { type: 'text/csv;charset=utf-8' }), namaBerkas('csv', waktu))
}

export function lembarXlsx(paket: PaketEkspor): Sheet<unknown>[] {
  return paket.sheets.map((s) => ({
    sheet: s.nama,
    data: [s.header.map(tebal), ...s.baris],
    columns: s.header.map((h) => ({ width: Math.min(28, Math.max(12, h.length + 3)) })),
    stickyRowsCount: 1,
  })) as unknown as Sheet<unknown>[]
}

export async function unduhXlsx(paket: PaketEkspor, waktu: number): Promise<void> {
  const { default: tulis } = await import('write-excel-file/browser')
  await tulis(lembarXlsx(paket) as never).toFile(namaBerkas('xlsx', waktu))
}
