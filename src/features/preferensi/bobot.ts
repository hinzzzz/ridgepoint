// Logika slider bobot: murni, deterministik, tanpa React.
import { VARIABEL, type Bobot, type Variabel } from '@/engine/types'
import { BOBOT_DEFAULT } from '@/engine/rules'

export const TOTAL_BOBOT = 100
export const BOBOT_MIN = 10
/** Nilai maksimum satu slider: sisanya harus cukup untuk 3 slider lain di minimum. */
export const BOBOT_MAKS = TOTAL_BOBOT - BOBOT_MIN * (VARIABEL.length - 1)

export const LABEL_VARIABEL: Record<Variabel, string> = {
  harga: 'Harga', jarak: 'Jarak', jam: 'Sisa jam buka', popularitas: 'Popularitas',
}

export const totalBobot = (b: Bobot): number => VARIABEL.reduce((s, k) => s + b[k], 0)

export function bobotValid(b: Bobot): boolean {
  return VARIABEL.every((k) => Number.isInteger(b[k]) && b[k] >= BOBOT_MIN) && totalBobot(b) === TOTAL_BOBOT
}

/**
 * Membagi `jumlah` (bilangan bulat >= 0) ke item menurut `bobot` (>= 0) dengan metode sisa terbesar.
 * Sisa dibagikan ke pecahan terbesar; seri diselesaikan menurut urutan indeks (deterministik).
 * `batas` (opsional) adalah kapasitas maksimum tiap item (sudah dijamin cukup oleh pemanggil).
 */
function bagi(jumlah: number, bobot: number[], batas?: number[]): number[] {
  const total = bobot.reduce((s, x) => s + x, 0)
  if (jumlah === 0 || total === 0) return bobot.map(() => 0)
  const nyata = bobot.map((w) => (jumlah * w) / total)
  const hasil = nyata.map((x) => Math.floor(x + 1e-9))
  let sisa = jumlah - hasil.reduce((s, x) => s + x, 0)
  const urutan = nyata
    .map((x, i) => ({ i, pecahan: x - Math.floor(x + 1e-9) }))
    .sort((a, b) => b.pecahan - a.pecahan || a.i - b.i)
  for (const { i } of urutan) {
    if (sisa <= 0) break
    if (batas && hasil[i] >= batas[i]) continue
    hasil[i] += 1
    sisa -= 1
  }
  // Pengaman: bila masih ada sisa (hanya mungkin karena batas), isi secara berurutan.
  for (let i = 0; sisa > 0 && i < hasil.length; i++) {
    const ruang = (batas ? batas[i] : Infinity) - hasil[i]
    const tambah = Math.min(ruang, sisa)
    hasil[i] += tambah
    sisa -= tambah
  }
  return hasil
}

/**
 * Mengubah satu slider. Nilai dibulatkan dan dijepit ke [BOBOT_MIN, BOBOT_MAKS]; selisihnya
 * ditanggung slider lain secara proporsional:
 * - naik: dikurangi dari "ruang" (nilai - minimum) tiap slider lain;
 * - turun: ditambahkan ke slider lain sebanding nilainya.
 * Total selalu 100 dan setiap slider >= 10. Urutan tie-break tetap: harga, jarak, jam, popularitas.
 */
export function ubahBobot(bobot: Bobot, kunci: Variabel, nilaiBaru: number): Bobot {
  const awal = bobotValid(bobot) ? bobot : { ...BOBOT_DEFAULT }
  const nilai = Math.min(BOBOT_MAKS, Math.max(BOBOT_MIN, Math.round(Number.isFinite(nilaiBaru) ? nilaiBaru : awal[kunci])))
  const delta = nilai - awal[kunci]
  if (delta === 0) return { ...awal }
  const lain = VARIABEL.filter((k) => k !== kunci)
  const hasil: Bobot = { ...awal, [kunci]: nilai }
  if (delta > 0) {
    const ruang = lain.map((k) => awal[k] - BOBOT_MIN)
    const potong = bagi(delta, ruang, ruang)
    lain.forEach((k, i) => { hasil[k] = awal[k] - potong[i] })
  } else {
    const tambah = bagi(-delta, lain.map((k) => awal[k]))
    lain.forEach((k, i) => { hasil[k] = awal[k] + tambah[i] })
  }
  return hasil
}

/** Mengambil bobot dari data tak tepercaya (mis. localStorage); null bila tidak valid. */
export function bobotDariData(x: unknown): Bobot | null {
  if (typeof x !== 'object' || x === null) return null
  const o = x as Record<string, unknown>
  const b = {} as Bobot
  for (const k of VARIABEL) {
    const v = o[k]
    if (typeof v !== 'number') return null
    b[k] = v
  }
  return bobotValid(b) ? b : null
}

/** Ringkasan bahasa manusia, mis. "Prioritas utama: harga (35%), lalu jarak (30%)." */
export function ringkasanBobot(b: Bobot): string {
  const nama: Record<Variabel, string> = { harga: 'harga', jarak: 'jarak', jam: 'sisa jam buka', popularitas: 'popularitas' }
  const urut = [...VARIABEL].sort((x, y) => b[y] - b[x] || VARIABEL.indexOf(x) - VARIABEL.indexOf(y))
  const puncak = urut.filter((k) => b[k] === b[urut[0]])
  if (puncak.length === VARIABEL.length) return 'Semua kriteria sama penting (25% masing-masing).'
  const daftar = (ks: Variabel[]) => (ks.length === 1 ? nama[ks[0]] : `${ks.slice(0, -1).map((k) => nama[k]).join(', ')} dan ${nama[ks[ks.length - 1]]}`)
  const utama = puncak.length === 1
    ? `Prioritas utama: ${nama[puncak[0]]} (${b[puncak[0]]}%)`
    : `Prioritas utama: ${daftar(puncak)} (masing-masing ${b[puncak[0]]}%)`
  const sisa = urut.filter((k) => !puncak.includes(k))
  const berikut = sisa.length > 0 ? `, lalu ${sisa.map((k) => `${nama[k]} (${b[k]}%)`).join(', ')}` : ''
  return `${utama}${berikut}.`
}
