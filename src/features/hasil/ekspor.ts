import type { HasilTersimpan } from '@/data/hasil'
import { KODE_KRITERIA } from '@/engine'
import { APP_NAME } from '@/lib/config'
import { KRITERIA } from '@/lib/kriteria'

export type SelEkspor = string | number

export interface SheetDataEkspor {
  nama: 'Data' | 'Bobot' | 'SAW' | 'WP' | 'AHP' | 'TOPSIS' | 'Fuzzy' | 'Rekap'
  header: string[]
  baris: SelEkspor[][]
}

export interface PaketEkspor {
  metadata: [string, SelEkspor][]
  sheets: SheetDataEkspor[]
}

const bulat = (n: number, digit = 6): number => {
  if (!Number.isFinite(n)) return 0
  const k = 10 ** digit
  return Math.round(n * k) / k
}

/** Sel yang diawali = + - @ atau tab/CR dinetralkan agar tidak dieksekusi sebagai rumus spreadsheet. */
export function netralkanRumus(teks: string): string {
  return /^[=+\-@\t\r]/.test(teks) ? `'${teks}` : teks
}

function selCsv(v: SelEkspor): string {
  const teks = typeof v === 'number' ? (Number.isFinite(v) ? String(v) : '') : netralkanRumus(v)
  return /[",\r\n]/.test(teks) ? `"${teks.replace(/"/g, '""')}"` : teks
}

/** Menyusun seluruh data ekspor (8 sheet Excel + metadata). */
export function susunEkspor(tersimpan: HasilTersimpan): PaketEkspor {
  const { pengaturan, bobotAktif, hasil, dibuatPada } = tersimpan
  const { saw, wp, ahp, topsis, sugeno, mamdani, konsensus, skorKonversi, kuotaLolos } = hasil

  const metadata: [string, SelEkspor][] = [
    ['Aplikasi', APP_NAME],
    ['Dibuat pada (ISO)', new Date(dibuatPada).toISOString()],
    ['Jumlah Kandidat', konsensus.length],
    ['Kuota Lolos', kuotaLolos],
    ['Sumber Bobot', pengaturan.sumberBobot === 'ahp' ? 'Prioritas AHP' : 'Tetap / Kustom'],
    ['Bobot C1 IPK', bulat(bobotAktif.C1, 6)],
    ['Bobot C2 Tes Teknis', bulat(bobotAktif.C2, 6)],
    ['Bobot C3 Microteaching', bulat(bobotAktif.C3, 6)],
    ['Bobot C4 Beban SKS', bulat(bobotAktif.C4, 6)],
    ['AHP Lambda Maks', bulat(ahp.konsistensi.lambdaMaks, 6)],
    ['AHP CI', bulat(ahp.konsistensi.ci, 6)],
    ['AHP RI', bulat(ahp.konsistensi.ri, 2)],
    ['AHP CR', bulat(ahp.konsistensi.cr, 6)],
    ['AHP Konsisten', ahp.konsistensi.konsisten ? 'Ya (CR <= 0.10)' : 'Tidak (CR > 0.10)'],
  ]

  const sheetData: SheetDataEkspor = {
    nama: 'Data',
    header: [
      'Kode',
      'Nama Kandidat',
      'IPK',
      'Nilai Tes Teknis',
      'Nilai Microteaching',
      'Beban SKS',
      'Skor C1 (IPK)',
      'Skor C2 (Tes Teknis)',
      'Skor C3 (Microteaching)',
      'Skor C4 (Beban SKS)',
    ],
    baris: skorKonversi.map((s) => [
      s.kandidat.kode,
      s.kandidat.nama,
      s.kandidat.ipk,
      s.kandidat.nilaiTesTeknis,
      s.kandidat.nilaiMicroteaching,
      s.kandidat.bebanSks,
      s.skor.C1,
      s.skor.C2,
      s.skor.C3,
      s.skor.C4,
    ]),
  }

  const sheetBobot: SheetDataEkspor = {
    nama: 'Bobot',
    header: ['Parameter / Kode', 'Keterangan', 'Jenis', 'Bobot Aktif', 'Bobot AHP'],
    baris: [
      ...KRITERIA.map((kr) => [
        kr.kode,
        kr.nama,
        kr.atribut === 'benefit' ? 'Benefit' : 'Cost',
        bulat(bobotAktif[kr.kode], 6),
        bulat(ahp.bobotPrioritas[kr.kode], 6),
      ]),
      ['', '', '', '', ''],
      ...metadata.map(([k, v]): SelEkspor[] => [k, v, '', '', '']),
    ],
  }

  const sawR = new Map(saw.matriksR.map((r) => [r.kandidat.id, r.nilai]))
  const sawW = new Map(saw.matriksTerbobot.map((r) => [r.kandidat.id, r.nilai]))
  const sheetSaw: SheetDataEkspor = {
    nama: 'SAW',
    header: ['Peringkat', 'Kode', 'Nama Kandidat', 'R C1', 'R C2', 'R C3', 'R C4', 'Terbobot C1', 'Terbobot C2', 'Terbobot C3', 'Terbobot C4', 'Nilai Akhir (V)'],
    baris: saw.hasil.map((h) => {
      const r = sawR.get(h.kandidat.id)!
      const w = sawW.get(h.kandidat.id)!
      return [
        h.peringkat,
        h.kandidat.kode,
        h.kandidat.nama,
        ...KODE_KRITERIA.map((k) => bulat(r[k], 6)),
        ...KODE_KRITERIA.map((k) => bulat(w[k], 6)),
        bulat(h.nilai, 6),
      ]
    }),
  }

  const wpF = new Map(wp.faktorPangkat.map((r) => [r.kandidat.id, r.nilai]))
  const sheetWp: SheetDataEkspor = {
    nama: 'WP',
    header: ['Peringkat', 'Kode', 'Nama Kandidat', 'Faktor C1', 'Faktor C2', 'Faktor C3', 'Faktor C4', 'Vektor S', 'Nilai Akhir (V)'],
    baris: wp.hasil.map((h) => {
      const f = wpF.get(h.kandidat.id)!
      return [
        h.peringkat,
        h.kandidat.kode,
        h.kandidat.nama,
        ...KODE_KRITERIA.map((k) => bulat(f[k], 6)),
        bulat(h.nilaiS, 6),
        bulat(h.nilai, 6),
      ]
    }),
  }

  const ahpL = new Map(ahp.prioritasLokal.map((r) => [r.kandidat.id, r.nilai]))
  const sheetAhp: SheetDataEkspor = {
    nama: 'AHP',
    header: ['Peringkat', 'Kode', 'Nama Kandidat', 'Lokal C1', 'Lokal C2', 'Lokal C3', 'Lokal C4', 'Prioritas Global (V)'],
    baris: ahp.hasil.map((h) => {
      const l = ahpL.get(h.kandidat.id)!
      return [
        h.peringkat,
        h.kandidat.kode,
        h.kandidat.nama,
        ...KODE_KRITERIA.map((k) => bulat(l[k], 6)),
        bulat(h.nilai, 6),
      ]
    }),
  }

  const topsisY = new Map(topsis.matriksY.map((r) => [r.kandidat.id, r.nilai]))
  const sheetTopsis: SheetDataEkspor = {
    nama: 'TOPSIS',
    header: ['Peringkat', 'Kode', 'Nama Kandidat', 'Y C1', 'Y C2', 'Y C3', 'Y C4', 'D+', 'D-', 'Nilai Preferensi (V)'],
    baris: topsis.hasil.map((h) => {
      const y = topsisY.get(h.kandidat.id)!
      return [
        h.peringkat,
        h.kandidat.kode,
        h.kandidat.nama,
        ...KODE_KRITERIA.map((k) => bulat(y[k], 6)),
        bulat(h.dPlus, 6),
        bulat(h.dMin, 6),
        bulat(h.nilai, 6),
      ]
    }),
  }

  const sugMap = new Map(sugeno.rincian.map((r) => [r.kandidat.id, r]))
  const mamMap = new Map(mamdani.rincian.map((r) => [r.kandidat.id, r]))
  const sheetFuzzy: SheetDataEkspor = {
    nama: 'Fuzzy',
    header: [
      'Kode',
      'Nama Kandidat',
      'BAIK C1 (IPK)',
      'BAIK C2 (Tes Teknis)',
      'BAIK C3 (Microteaching)',
      'BAIK C4 (Beban SKS)',
      'Skor Sugeno (0-100)',
      'Peringkat Sugeno',
      'Skor Mamdani (0-100)',
      'Peringkat Mamdani',
    ],
    baris: konsensus.map((b) => {
      const s = sugMap.get(b.kandidat.id)!
      const m = mamMap.get(b.kandidat.id)!
      return [
        b.kandidat.kode,
        b.kandidat.nama,
        ...KODE_KRITERIA.map((k) => bulat(s.derajat[k].baik, 4)),
        bulat(s.skor, 2),
        b.metode.sugeno.peringkat,
        bulat(m.skor, 2),
        b.metode.mamdani.peringkat,
      ]
    }),
  }

  const sheetRekap: SheetDataEkspor = {
    nama: 'Rekap',
    header: [
      'Peringkat Konsensus',
      'Kode',
      'Nama Kandidat',
      'SAW Nilai',
      'SAW Peringkat',
      'WP Nilai',
      'WP Peringkat',
      'AHP Nilai',
      'AHP Peringkat',
      'TOPSIS Nilai',
      'TOPSIS Peringkat',
      'Sugeno Skor',
      'Sugeno Peringkat',
      'Mamdani Skor',
      'Mamdani Peringkat',
      'Rata-rata Peringkat',
      'Status',
    ],
    baris: konsensus.map((b) => [
      b.peringkat,
      b.kandidat.kode,
      b.kandidat.nama,
      bulat(b.metode.saw.nilai, 6),
      b.metode.saw.peringkat,
      bulat(b.metode.wp.nilai, 6),
      b.metode.wp.peringkat,
      bulat(b.metode.ahp.nilai, 6),
      b.metode.ahp.peringkat,
      bulat(b.metode.topsis.nilai, 6),
      b.metode.topsis.peringkat,
      bulat(b.metode.sugeno.nilai, 2),
      b.metode.sugeno.peringkat,
      bulat(b.metode.mamdani.nilai, 2),
      b.metode.mamdani.peringkat,
      bulat(b.rataRataPeringkat, 4),
      b.status,
    ]),
  }

  return {
    metadata,
    sheets: [sheetData, sheetBobot, sheetSaw, sheetWp, sheetAhp, sheetTopsis, sheetFuzzy, sheetRekap],
  }
}

export function keCsv(paket: PaketEkspor): string {
  const rekap = paket.sheets.find((s) => s.nama === 'Rekap')!
  const baris: string[] = ['# Pengaturan & Parameter SPK Asisten Lab']
  for (const [k, v] of paket.metadata) baris.push(`${selCsv(`# ${k}`)},${selCsv(v)}`)
  baris.push('')
  baris.push(rekap.header.map(selCsv).join(','))
  for (const r of rekap.baris) baris.push(r.map(selCsv).join(','))
  return `\uFEFF${baris.join('\r\n')}\r\n`
}

const dua = (n: number) => String(n).padStart(2, '0')
export function namaBerkas(ekstensi: 'csv' | 'xlsx', waktu: number): string {
  const d = new Date(waktu)
  return `spk-asisten-lab-hasil-${d.getFullYear()}${dua(d.getMonth() + 1)}${dua(d.getDate())}-${dua(d.getHours())}${dua(d.getMinutes())}.${ekstensi}`
}
