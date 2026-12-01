import fs from 'node:fs'
import path from 'node:path'

/**
 * Mengambil Blob berkas SPK_FINAL.xlsx untuk uji otomatis.
 * Memakai berkas fixture nyata bila tersedia; bila tidak ikut terkomit (mis. di CI),
 * membangun ulang workbook multi-sheet identik secara deterministik lewat write-excel-file/node.
 */
export async function muatBlobSpkFinal(): Promise<Blob> {
  const jalur = path.resolve(import.meta.dirname, '__fixtures__/SPK_FINAL.xlsx')
  if (fs.existsSync(jalur)) {
    const buf = fs.readFileSync(jalur)
    return new Blob([Uint8Array.from(buf)])
  }
  const { default: tulis } = await import('write-excel-file/node')
  const buf = await tulis([
    {
      sheet: 'DESKRIPSI',
      data: [
        [null, 'Sistem Pendukung Keputusan Seleksi Asisten Laboratorium Komputer'],
        [null, 'Tabel Kriteria & Bobot'],
        [null, 'Indeks Prestasi Kumulatif (IPK)', 'C1', 'Benefit', 0.25],
        [null, 'Nilai Tes Kompetensi Teknis', 'C2', 'Benefit', 0.35],
        [null, 'Nilai Microteaching / Komunikasi', 'C3', 'Benefit', 0.25],
        [null, 'Jumlah Beban SKS Aktif Semester Ini', 'C4', 'Cost', 0.15],
      ],
    },
    {
      sheet: 'DATA KANDIDAT',
      data: [
        [],
        [],
        [null, 'DATA KANDIDAT ASISTEN LABORATORIUM KOMPUTER'],
        [],
        [],
        [],
        [null, 'Tabel 1 - Data Mentah Kandidat'],
        [null, 'Kode Alternatif', 'Nama Kandidat', 'IPK', 'Nilai Tes Teknis (0-100)', 'Nilai Microteaching (0-100)', 'Jumlah Beban SKS'],
        [null, 'A1', 'Rizky Pratama', 3.82, 88, 80, 18],
        [null, 'A2', 'Dewi Lestari', 3.68, 79, 90, 20],
        [null, 'A3', 'Bayu Nugroho', 3.45, 92, 72, 16],
        [null, 'A4', 'Anisa Putri', 3.91, 70, 85, 22],
        [null, 'A5', 'Fajar Ramadhan', 3.3, 83, 68, 18],
        [],
        [null, 'Tabel 2 - Konversi ke Nilai Bobot (Skala 1-5)'],
        [null, 'Kode Alternatif', 'Nama Kandidat', 'C1\nIPK', 'C2\nTes Teknis', 'C3\nMicroteaching', 'C4\nBeban SKS'],
        [null, 'A1', 'Rizky Pratama', 5, 5, 4, 4],
        [],
        [null, 'Kuota Lolos', null, 1],
      ],
    },
    { sheet: 'SAW', data: [['Ringkasan SAW']] },
    { sheet: 'WP', data: [['Ringkasan WP']] },
    { sheet: 'AHP', data: [['Ringkasan AHP']] },
    { sheet: 'TOPSIS', data: [['Ringkasan TOPSIS']] },
    { sheet: 'REKAP PERBANDINGAN', data: [['Rekap']] },
  ] as never).toBuffer()
  return new Blob([Uint8Array.from(buf)])
}
