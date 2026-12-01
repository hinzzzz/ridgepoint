// Penyusunan data ekspor (CSV/XLSX/cetak). TypeScript murni: tanpa DOM dan tanpa pustaka Excel.
// Semua angka dibaca dari objek hasil engine; modul ini tidak menghitung ulang skor.
import type { HasilPipeline, TempatBerperingkat } from '@/engine/pipeline'
import { formatJam } from '@/engine/time'
import { NAMA_HARI, VARIABEL, type Preferensi } from '@/engine/types'
import { APP_NAME } from '@/lib/config'
import { LABEL_VARIABEL } from '../preferensi/bobot'
import { kontribusiKriteria, linkAman } from './logika'

export type SelEkspor = string | number
export interface TabelEkspor {
  /** Pasangan label-nilai: preferensi yang dipakai dan ringkasan hitungan. */
  preferensi: [string, SelEkspor][]
  header: string[]
  baris: SelEkspor[][]
}

const bulat = (n: number, digit: number): number => {
  if (!Number.isFinite(n)) return 0
  const k = 10 ** digit
  return Math.round(n * k) / k
}

export const HEADER_HASIL: readonly string[] = [
  'Peringkat', 'Nama', 'Skor (0-100)',
  'Harga min (Rp)', 'Harga maks (Rp)', 'Jarak (km)', 'Sisa waktu buka (menit)', 'Rating', 'Jumlah ulasan',
  ...VARIABEL.map((v) => `Derajat BAIK ${LABEL_VARIABEL[v]} (0-1)`),
  ...VARIABEL.map((v) => `Poin ${LABEL_VARIABEL[v]} (bobot x derajat BAIK)`),
  'Alamat', 'Tautan peta',
]

export function barisEkspor(t: TempatBerperingkat, pref: Preferensi): SelEkspor[] {
  const kontribusi = kontribusiKriteria(t.rincian, pref.bobot)
  return [
    t.peringkat, t.place.nama, bulat(t.rincian.skor, 2),
    t.place.hargaMin, t.place.hargaMax, bulat(t.jarakKm, 3), Math.round(t.sisaMenit), t.place.rating, t.place.jumlahUlasan,
    ...kontribusi.map((k) => bulat(k.baik, 4)),
    ...kontribusi.map((k) => bulat(k.poin, 2)),
    t.place.alamat, linkAman(t.place.linkMaps) ?? '',
  ]
}

export function susunEkspor(pref: Preferensi, hasil: HasilPipeline, jumlahData: number, dibuatPada: number): TabelEkspor {
  const preferensi: [string, SelEkspor][] = [
    ['Aplikasi', APP_NAME],
    ['Dibuat pada (ISO)', new Date(dibuatPada).toISOString()],
    ['Lokasi lintang (lat)', bulat(pref.lokasi.lat, 6)],
    ['Lokasi bujur (lng)', bulat(pref.lokasi.lng, 6)],
    ['Hari kunjungan', NAMA_HARI[pref.hari]],
    ['Jam kunjungan', formatJam(pref.jamKunjungan)],
    ['Jam pulang', formatJam(pref.jamPulang)],
    ['Harga minimum (Rp)', pref.hargaMin],
    ['Harga maksimum (Rp)', pref.hargaMaks],
    ['Jarak maksimum (km; 0 = semua jarak)', pref.jarakMaksKm],
    ['Jarak maksimum efektif dipakai (km)', bulat(hasil.jarakMaksEfektifKm, 3)],
    ...VARIABEL.map((v): [string, SelEkspor] => [`Bobot ${LABEL_VARIABEL[v]} (%)`, pref.bobot[v]]),
    ['Jumlah tempat di data', jumlahData],
    ['Jumlah tempat lolos filter keras', hasil.peringkat.length],
  ]
  return { preferensi, header: [...HEADER_HASIL], baris: hasil.peringkat.map((t) => barisEkspor(t, pref)) }
}

/** Sel yang diawali = + - @ atau tab/CR dibaca spreadsheet sebagai rumus; diberi awalan apostrof (OWASP CSV injection). */
export function netralkanRumus(teks: string): string {
  return /^[=+\-@\t\r]/.test(teks) ? `'${teks}` : teks
}

function selCsv(v: SelEkspor): string {
  const teks = typeof v === 'number' ? (Number.isFinite(v) ? String(v) : '') : netralkanRumus(v)
  return /[",\r\n]/.test(teks) ? `"${teks.replace(/"/g, '""')}"` : teks
}

/**
 * CSV UTF-8 dengan BOM (agar Excel membaca huruf Indonesia), pemisah koma, titik desimal, akhir baris CRLF.
 * Blok preferensi di atas diawali "#": baris "# Preferensi", pasangan label,nilai, lalu satu baris kosong
 * dan baru header tabel. Pengolah CSV yang ingin tabelnya saja cukup membuang baris sampai baris kosong pertama.
 */
export function keCsv(t: TabelEkspor): string {
  const baris: string[] = ['# Preferensi yang dipakai']
  for (const [k, v] of t.preferensi) baris.push(`${selCsv(`# ${k}`)},${selCsv(v)}`)
  baris.push('')
  baris.push(t.header.map(selCsv).join(','))
  for (const r of t.baris) baris.push(r.map(selCsv).join(','))
  return `\uFEFF${baris.join('\r\n')}\r\n`
}

const dua = (n: number) => String(n).padStart(2, '0')
export function namaBerkas(ekstensi: 'csv' | 'xlsx', waktu: number): string {
  const d = new Date(waktu)
  return `ridgepoint-hasil-${d.getFullYear()}${dua(d.getMonth() + 1)}${dua(d.getDate())}-${dua(d.getHours())}${dua(d.getMinutes())}.${ekstensi}`
}

/** Baris yang dicetak: dibatasi agar halaman cetak tidak ribuan lembar. */
export const BATAS_CETAK = 100
