// Penyimpanan preferensi di localStorage (versi skema + penanganan error). Murni terhadap `Storage` yang disuntik.
import { koordinatValid } from '@/engine/geo'
import { parseJam } from '@/engine/time'
import type { Hari } from '@/engine/types'
import { bobotDariData } from './bobot'
import { klemRentang, type RentangHarga } from './harga'
import { formAwal, JARAK_MAKS_INPUT_KM, type FormPref } from './model'
import type { SumberLokasi } from './lokasi'

export const KUNCI_PREFERENSI = 'ridgepoint:preferensi'
export const VERSI_SKEMA = 1

export interface LokasiTersimpan { lat: number; lng: number; sumber: SumberLokasi }
export interface Tersimpan {
  versi: number
  /** ISO; waktu kunjungan hanya dipulihkan bila disimpan pada hari kalender yang sama. */
  disimpanPada: string
  lokasi: LokasiTersimpan | null
  form: FormPref
}

export type HasilSimpan = { ok: true } | { ok: false; pesan: string }
export type HasilMuat =
  | { tipe: 'kosong' }
  | { tipe: 'ok'; data: Tersimpan }
  | { tipe: 'rusak'; pesan: string }

export function simpanPreferensi(storage: Pick<Storage, 'setItem'> | null, data: Omit<Tersimpan, 'versi'>): HasilSimpan {
  if (!storage) return { ok: false, pesan: 'Penyimpanan peramban tidak tersedia, jadi preferensi tidak akan diingat.' }
  try {
    storage.setItem(KUNCI_PREFERENSI, JSON.stringify({ versi: VERSI_SKEMA, ...data }))
    return { ok: true }
  } catch {
    return { ok: false, pesan: 'Preferensi tidak bisa disimpan di peramban ini (penyimpanan penuh atau diblokir).' }
  }
}

const adalahObjek = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const angka = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null)
const samaHari = (a: Date, b: Date) => a.toDateString() === b.toDateString()

/**
 * Membaca dan memvalidasi preferensi. Bidang yang tidak valid jatuh ke nilai bawaan satu per satu;
 * JSON rusak atau bentuk salah -> 'rusak'; versi skema lain -> 'kosong' (diam-diam dibuang).
 */
export function muatPreferensi(storage: Pick<Storage, 'getItem'> | null, batas: RentangHarga, sekarang: Date): HasilMuat {
  if (!storage) return { tipe: 'kosong' }
  let mentah: string | null
  try { mentah = storage.getItem(KUNCI_PREFERENSI) } catch { return { tipe: 'kosong' } }
  if (mentah === null) return { tipe: 'kosong' }
  let o: unknown
  try { o = JSON.parse(mentah) } catch { return { tipe: 'rusak', pesan: 'Preferensi tersimpan rusak, jadi dipakai pengaturan bawaan.' } }
  if (!adalahObjek(o)) return { tipe: 'rusak', pesan: 'Preferensi tersimpan tidak terbaca, jadi dipakai pengaturan bawaan.' }
  if (o.versi !== VERSI_SKEMA) return { tipe: 'kosong' }

  const bawaan = formAwal(batas, sekarang)
  const f = adalahObjek(o.form) ? o.form : {}
  const disimpan = typeof o.disimpanPada === 'string' ? new Date(o.disimpanPada) : null
  const hariIni = disimpan !== null && !Number.isNaN(disimpan.getTime()) && samaHari(disimpan, sekarang)

  const form: FormPref = { ...bawaan }
  if (hariIni) {
    const hari = angka(f.hari)
    if (hari !== null && Number.isInteger(hari) && hari >= 0 && hari <= 6) form.hari = hari as Hari
    if (typeof f.jamKunjungan === 'string' && parseJam(f.jamKunjungan) !== null) form.jamKunjungan = f.jamKunjungan
    if (typeof f.jamPulang === 'string' && parseJam(f.jamPulang) !== null) form.jamPulang = f.jamPulang
  }
  if (adalahObjek(f.harga)) {
    const lo = angka(f.harga.min)
    const hi = angka(f.harga.maks)
    if (lo !== null && hi !== null && hi >= batas.min && lo <= batas.maks) form.harga = klemRentang({ min: lo, maks: hi }, batas)
  }
  if (typeof f.jarakSemua === 'boolean') form.jarakSemua = f.jarakSemua
  const jk = angka(f.jarakKm)
  if (jk !== null && jk > 0 && jk <= JARAK_MAKS_INPUT_KM) form.jarakKm = jk
  const bobot = bobotDariData(f.bobot)
  if (bobot) form.bobot = bobot

  let lokasi: LokasiTersimpan | null = null
  if (adalahObjek(o.lokasi)) {
    const lat = angka(o.lokasi.lat)
    const lng = angka(o.lokasi.lng)
    const s = o.lokasi.sumber
    if (lat !== null && lng !== null && koordinatValid(lat, lng) && (s === 'gps' || s === 'peta' || s === 'manual')) lokasi = { lat, lng, sumber: s }
  }
  return { tipe: 'ok', data: { versi: VERSI_SKEMA, disimpanPada: typeof o.disimpanPada === 'string' ? o.disimpanPada : sekarang.toISOString(), lokasi, form } }
}
