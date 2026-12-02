import type { HasilTersimpan } from '@/data/hasil'
import {
  KODE_KRITERIA,
  MODEL_MAMDANI_DEFAULT,
  type HimpunanFuzzy,
  type ModelMamdani,
  type RincianMamdani,
} from '@/engine'
import { APP_NAME } from '@/lib/config'
import { KRITERIA } from '@/lib/kriteria'
import { formatTeksRule } from '../pengaturan/ruleStudio'

export type SelEkspor = string | number

export interface SheetDataEkspor {
  nama: 'Data' | 'Bobot' | 'SAW' | 'WP' | 'AHP' | 'TOPSIS' | 'Fuzzy' | 'Rekap'
  header: string[]
  baris: SelEkspor[][]
}

export interface PaketEkspor {
  metadata: [string, SelEkspor][]
  sheets: SheetDataEkspor[]
  fuzzyTambahan?: SelEkspor[][]
}

const JUMLAH_KOLOM_FUZZY = 10
const padFuzzy = (sel: SelEkspor[]): SelEkspor[] => {
  const out = sel.slice(0, JUMLAH_KOLOM_FUZZY)
  while (out.length < JUMLAH_KOLOM_FUZZY) out.push('')
  return out
}

export function formatParamHimpunan(h: HimpunanFuzzy): string {
  const bagian = [`a=${h.a}`, `b=${h.b}`]
  if (typeof h.c === 'number') bagian.push(`c=${h.c}`)
  if (typeof h.d === 'number') bagian.push(`d=${h.d}`)
  return bagian.join(', ')
}

export function formatDerajatMamdaniKriteria(
  r: RincianMamdani,
  kode: (typeof KODE_KRITERIA)[number],
): string {
  const daftar = r.derajatMamdani?.[kode]?.daftar
  if (!daftar || daftar.length === 0) return '–'
  return daftar.map((d) => `${d.label}=${bulat(d.mu, 4)}`).join('; ')
}

export function formatRuleAktifKandidat(r: RincianMamdani): string {
  if (r.netral || !r.aturanAktif || r.aturanAktif.length === 0) {
    return 'Tidak ada rule aktif (netral 50)'
  }
  return [...r.aturanAktif]
    .sort((a, b) => b.alpha - a.alpha || a.kode.localeCompare(b.kode, 'id'))
    .map((a) => `${a.kode}(${bulat(a.alpha, 4)})`)
    .join('; ')
}

function susunBagianModelMamdani(
  model: ModelMamdani,
  konsensus: HasilTersimpan['hasil']['konsensus'],
  mamMap: Map<number, RincianMamdani>,
): SelEkspor[][] {
  const baris: SelEkspor[][] = []
  const ruleAktifModel = model.rule.filter((r) => r.aktif)

  baris.push(padFuzzy([]))
  baris.push(padFuzzy(['Model Fuzzy Mamdani – Himpunan & Parameter']))
  baris.push(padFuzzy(['Variabel', 'Domain', 'Himpunan', 'Tipe', 'a', 'b', 'c', 'd']))

  for (const kr of model.input) {
    for (const h of kr.himpunan) {
      baris.push(
        padFuzzy([
          `${kr.kode} ${kr.nama ?? kr.kode}`,
          `${kr.min}–${kr.maks}`,
          h.label,
          h.tipe,
          h.a,
          h.b,
          typeof h.c === 'number' ? h.c : '–',
          typeof h.d === 'number' ? h.d : '–',
        ]),
      )
    }
  }
  for (const h of model.output.himpunan) {
    baris.push(
      padFuzzy([
        `Output ${model.output.nama ?? 'Kelayakan'}`,
        `${model.output.min}–${model.output.maks}`,
        h.label,
        h.tipe,
        h.a,
        h.b,
        typeof h.c === 'number' ? h.c : '–',
        typeof h.d === 'number' ? h.d : '–',
      ]),
    )
  }

  baris.push(padFuzzy([]))
  baris.push(
    padFuzzy([
      'Model Fuzzy Mamdani – Daftar Rule Aktif',
      `${ruleAktifModel.length} dari ${model.rule.length} rule aktif`,
    ]),
  )
  baris.push(padFuzzy(['Kode', 'Operator', 'Kondisi (IF)', 'Output (THEN)', 'Status']))
  for (const r of ruleAktifModel) {
    const teks = formatTeksRule(r, model)
    baris.push(padFuzzy([r.kode, r.operator, teks.antecedent, teks.outputLabel, 'Aktif']))
  }

  baris.push(padFuzzy([]))
  baris.push(padFuzzy(['Rincian Mamdani per Kandidat']))
  baris.push(
    padFuzzy([
      'Kode',
      'Nama Kandidat',
      'μ C1 (IPK)',
      'μ C2 (Tes Teknis)',
      'μ C3 (Microteaching)',
      'μ C4 (Beban SKS)',
      'Rule Aktif (α > 0)',
      'Skor Mamdani',
      'Label Keluaran',
      'Confidence',
    ]),
  )
  for (const b of konsensus) {
    const m = mamMap.get(b.kandidat.id)!
    baris.push(
      padFuzzy([
        b.kandidat.kode,
        b.kandidat.nama,
        formatDerajatMamdaniKriteria(m, 'C1'),
        formatDerajatMamdaniKriteria(m, 'C2'),
        formatDerajatMamdaniKriteria(m, 'C3'),
        formatDerajatMamdaniKriteria(m, 'C4'),
        formatRuleAktifKandidat(m),
        bulat(m.skor, 2),
        m.label ?? '–',
        m.confidence !== undefined ? bulat(m.confidence, 4) : 0,
      ]),
    )
  }

  return baris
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
  const modelMamdani = pengaturan.modelMamdani ?? MODEL_MAMDANI_DEFAULT
  const fuzzyTambahan = susunBagianModelMamdani(modelMamdani, konsensus, mamMap)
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
    baris: [
      ...konsensus.map((b) => {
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
      ...fuzzyTambahan,
    ],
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
    fuzzyTambahan,
  }
}

export function keCsv(paket: PaketEkspor): string {
  const rekap = paket.sheets.find((s) => s.nama === 'Rekap')!
  const baris: string[] = ['# Pengaturan & Parameter SPK Asisten Lab']
  for (const [k, v] of paket.metadata) baris.push(`${selCsv(`# ${k}`)},${selCsv(v)}`)
  baris.push('')
  baris.push(rekap.header.map(selCsv).join(','))
  for (const r of rekap.baris) baris.push(r.map(selCsv).join(','))
  if (paket.fuzzyTambahan && paket.fuzzyTambahan.length > 0) {
    baris.push('')
    baris.push('# Ringkasan Model & Rincian Fuzzy Mamdani')
    for (const r of paket.fuzzyTambahan) {
      const terisi = [...r]
      while (terisi.length > 0 && terisi[terisi.length - 1] === '') terisi.pop()
      baris.push(terisi.map(selCsv).join(','))
    }
  }
  return `\uFEFF${baris.join('\r\n')}\r\n`
}

const dua = (n: number) => String(n).padStart(2, '0')
export function namaBerkas(ekstensi: 'csv' | 'xlsx', waktu: number): string {
  const d = new Date(waktu)
  return `spk-asisten-lab-hasil-${d.getFullYear()}${dua(d.getMonth() + 1)}${dua(d.getDate())}-${dua(d.getHours())}${dua(d.getMinutes())}.${ekstensi}`
}
