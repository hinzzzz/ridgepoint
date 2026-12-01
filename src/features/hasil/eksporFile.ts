// Ekspor ke berkas (butuh DOM). Dimuat malas lewat import() dari tombol ekspor, jadi pustaka Excel
// dan kode ini tidak masuk bundel awal.
import type { Sheet } from 'write-excel-file/browser'
import { keCsv, namaBerkas, type SelEkspor, type TabelEkspor } from './ekspor'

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
  // Beri waktu browser memulai unduhan sebelum URL dicabut.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function unduhCsv(t: TabelEkspor, waktu: number): void {
  unduhBlob(new Blob([keCsv(t)], { type: 'text/csv;charset=utf-8' }), namaBerkas('csv', waktu))
}

export function lembarXlsx(t: TabelEkspor): Sheet<unknown>[] {
  const hasil = {
    sheet: 'Hasil',
    data: [t.header.map(tebal), ...t.baris],
    columns: t.header.map((h) => ({ width: h === 'Nama' ? 36 : h === 'Alamat' || h === 'Tautan peta' ? 40 : Math.min(26, Math.max(12, h.length * 0.9)) })),
    stickyRowsCount: 1,
  }
  const pref = {
    sheet: 'Preferensi',
    data: [[tebal('Preferensi'), tebal('Nilai')], ...t.preferensi.map(([k, v]): SelEkspor[] => [k, v])],
    columns: [{ width: 42 }, { width: 28 }],
  }
  // "Hasil" pertama agar terbuka lebih dulu.
  return [hasil, pref] as unknown as Sheet<unknown>[]
}

export async function unduhXlsx(t: TabelEkspor, waktu: number): Promise<void> {
  const { default: tulis } = await import('write-excel-file/browser')
  await tulis(lembarXlsx(t) as never).toFile(namaBerkas('xlsx', waktu))
}
