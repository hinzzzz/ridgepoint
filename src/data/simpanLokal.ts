// Penyimpanan opsional data tempat TERURAI (bukan berkas aslinya) di IndexedDB peramban, agar refresh tidak meminta unggah ulang.
// Tidak pernah dikirim ke server. Pemulihan selalu atas persetujuan pengguna (tombol Pulihkan), dan ada tombol Hapus.
// Semua fungsi IndexedDB tidak melempar galat: gagal = null/false (mode privat, kuota, peramban lama).
import type { JamBuka, Place } from '@/engine/types'

export const NAMA_DB = 'ridgepoint'
export const NAMA_STORE = 'data'
export const KUNCI_REKAMAN = 'terakhir'
export const VERSI_REKAMAN = 1
const MAKS_TEMPAT = 200_000

export interface RekamanData { versi: number; nama: string; places: Place[]; disimpanPada: number }
export interface InfoRekaman { nama: string; jumlah: number; disimpanPada: number }

const adalahAngka = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const adalahObjek = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

function jamValid(x: unknown): x is JamBuka | null {
  if (x === null) return true
  return adalahObjek(x) && adalahAngka(x.buka) && adalahAngka(x.tutup) && x.buka >= 0 && x.buka <= 1440 && x.tutup >= 0 && x.tutup <= 1440
}

/** Memeriksa satu per satu; data rusak/diubah -> null (jangan dipulihkan sebagian). */
export function pulihkanPlaces(mentah: unknown): Place[] | null {
  if (!Array.isArray(mentah) || mentah.length === 0 || mentah.length > MAKS_TEMPAT) return null
  const idDipakai = new Set<number>()
  for (const p of mentah) {
    if (!adalahObjek(p)) return null
    if (!Number.isInteger(p.id) || idDipakai.has(p.id as number)) return null
    idDipakai.add(p.id as number)
    if (typeof p.nama !== 'string' || typeof p.alamat !== 'string' || typeof p.linkMaps !== 'string') return null
    if (![p.hargaMin, p.hargaMax, p.rating, p.jumlahUlasan, p.lat, p.lng].every(adalahAngka)) return null
    if ((p.hargaMin as number) < 0 || (p.hargaMax as number) < (p.hargaMin as number)) return null
    if (Math.abs(p.lat as number) > 90 || Math.abs(p.lng as number) > 180) return null
    if (typeof p.bisaDiTempat !== 'boolean' || typeof p.buka24Jam !== 'boolean') return null
    if (!Array.isArray(p.jam) || p.jam.length !== 7 || !p.jam.every(jamValid)) return null
  }
  return mentah as Place[]
}

export function periksaRekaman(mentah: unknown): RekamanData | null {
  if (!adalahObjek(mentah) || mentah.versi !== VERSI_REKAMAN || typeof mentah.nama !== 'string' || !adalahAngka(mentah.disimpanPada)) return null
  const places = pulihkanPlaces(mentah.places)
  return places ? { versi: VERSI_REKAMAN, nama: mentah.nama, places, disimpanPada: mentah.disimpanPada } : null
}

const adaIdb = () => typeof indexedDB !== 'undefined'

function buka(): Promise<IDBDatabase | null> {
  if (!adaIdb()) return Promise.resolve(null)
  return new Promise((selesai) => {
    try {
      const req = indexedDB.open(NAMA_DB, 1)
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(NAMA_STORE)) req.result.createObjectStore(NAMA_STORE) }
      req.onsuccess = () => selesai(req.result)
      req.onerror = () => selesai(null)
      req.onblocked = () => selesai(null)
    } catch {
      selesai(null)
    }
  })
}

async function transaksi<T>(mode: IDBTransactionMode, kerja: (s: IDBObjectStore) => IDBRequest<T>): Promise<{ ok: boolean; nilai: T | undefined }> {
  const db = await buka()
  if (!db) return { ok: false, nilai: undefined }
  return new Promise((selesai) => {
    try {
      const tx = db.transaction(NAMA_STORE, mode)
      const req = kerja(tx.objectStore(NAMA_STORE))
      tx.oncomplete = () => { db.close(); selesai({ ok: true, nilai: req.result }) }
      tx.onerror = tx.onabort = () => { db.close(); selesai({ ok: false, nilai: undefined }) }
    } catch {
      db.close()
      selesai({ ok: false, nilai: undefined })
    }
  })
}

export async function simpanRekaman(nama: string, places: readonly Place[]): Promise<boolean> {
  const rek: RekamanData = { versi: VERSI_REKAMAN, nama, places: places as Place[], disimpanPada: Date.now() }
  return (await transaksi('readwrite', (s) => s.put(rek, KUNCI_REKAMAN))).ok
}

export async function bacaRekaman(): Promise<RekamanData | null> {
  const r = await transaksi<unknown>('readonly', (s) => s.get(KUNCI_REKAMAN))
  return r.ok ? periksaRekaman(r.nilai) : null
}

/** Menghapus rekaman; juga membuang rekaman rusak/versi lain. */
export async function hapusRekaman(): Promise<boolean> {
  return (await transaksi('readwrite', (s) => s.delete(KUNCI_REKAMAN))).ok
}
