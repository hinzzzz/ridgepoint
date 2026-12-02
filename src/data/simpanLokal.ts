// Penyimpanan opsional data kandidat TERURAI (bukan berkas aslinya) di IndexedDB peramban, agar refresh tidak meminta unggah ulang.
// Tidak pernah dikirim ke server. Pemulihan selalu atas persetujuan pengguna (tombol Pulihkan), dan ada tombol Hapus.
// Semua fungsi IndexedDB tidak melempar galat: gagal = null/false (mode privat, kuota, peramban lama).
import {
  buatModelMamdaniDefault,
  salinModelMamdani,
  validasiModelMamdani,
  type ModelMamdani,
} from '@/engine/mamdaniModel'
import { KUOTA_DEFAULT } from '@/lib/kriteria'
import type { Kandidat } from './types'

export const NAMA_DB = 'spk-asisten-lab'
export const NAMA_STORE = 'data'
export const KUNCI_REKAMAN = 'terakhir'
export const VERSI_REKAMAN = 2
export const KUNCI_MODEL_MAMDANI = 'model-mamdani'
export const VERSI_MODEL_MAMDANI = 1
const MAKS_KANDIDAT = 100_000

export interface RekamanData {
  versi: number
  nama: string
  kandidat: Kandidat[]
  kuotaLolos: number
  disimpanPada: number
}

export interface InfoRekaman {
  nama: string
  jumlah: number
  kuotaLolos: number
  disimpanPada: number
}

const adalahAngka = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const adalahObjek = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Memeriksa satu per satu; data rusak/diubah -> null (jangan dipulihkan sebagian). */
export function pulihkanKandidat(mentah: unknown): Kandidat[] | null {
  if (!Array.isArray(mentah) || mentah.length === 0 || mentah.length > MAKS_KANDIDAT) return null
  const idDipakai = new Set<number>()
  const kodeDipakai = new Set<string>()
  for (const k of mentah) {
    if (!adalahObjek(k)) return null
    if (!Number.isInteger(k.id) || idDipakai.has(k.id as number)) return null
    idDipakai.add(k.id as number)
    if (typeof k.kode !== 'string' || k.kode.trim() === '') return null
    const kunciKode = k.kode.trim().toUpperCase()
    if (kodeDipakai.has(kunciKode)) return null
    kodeDipakai.add(kunciKode)
    if (typeof k.nama !== 'string' || k.nama.trim() === '') return null
    if (![k.ipk, k.nilaiTesTeknis, k.nilaiMicroteaching, k.bebanSks].every(adalahAngka)) return null
    if ((k.ipk as number) < 0 || (k.ipk as number) > 4) return null
    if ((k.nilaiTesTeknis as number) < 0 || (k.nilaiTesTeknis as number) > 100) return null
    if ((k.nilaiMicroteaching as number) < 0 || (k.nilaiMicroteaching as number) > 100) return null
    if (!Number.isInteger(k.bebanSks) || (k.bebanSks as number) < 0) return null
  }
  return mentah as Kandidat[]
}

export function periksaRekaman(mentah: unknown): RekamanData | null {
  if (!adalahObjek(mentah) || mentah.versi !== VERSI_REKAMAN || typeof mentah.nama !== 'string' || !adalahAngka(mentah.disimpanPada)) {
    return null
  }
  const kandidat = pulihkanKandidat(mentah.kandidat)
  if (!kandidat) return null
  const kuotaLolos = Number.isInteger(mentah.kuotaLolos) && (mentah.kuotaLolos as number) >= 1
    ? (mentah.kuotaLolos as number)
    : KUOTA_DEFAULT
  return { versi: VERSI_REKAMAN, nama: mentah.nama, kandidat, kuotaLolos, disimpanPada: mentah.disimpanPada }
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

export async function simpanRekaman(nama: string, kandidat: readonly Kandidat[], kuotaLolos = KUOTA_DEFAULT): Promise<boolean> {
  const rek: RekamanData = {
    versi: VERSI_REKAMAN,
    nama,
    kandidat: kandidat as Kandidat[],
    kuotaLolos,
    disimpanPada: Date.now(),
  }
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

export interface RekamanModelMamdani {
  versi: number
  model: ModelMamdani
  disimpanPada: number
}

/** Memeriksa rekaman ModelMamdani tersimpan; data rusak/versi salah -> null. */
export function periksaModelMamdani(mentah: unknown): RekamanModelMamdani | null {
  if (!adalahObjek(mentah) || mentah.versi !== VERSI_MODEL_MAMDANI || !adalahAngka(mentah.disimpanPada)) {
    return null
  }
  const kandidatModel = mentah.model as ModelMamdani | undefined
  if (!validasiModelMamdani(kandidatModel).valid || !kandidatModel) return null
  return {
    versi: VERSI_MODEL_MAMDANI,
    model: salinModelMamdani(kandidatModel),
    disimpanPada: mentah.disimpanPada,
  }
}

/** Mengembalikan model tersimpan bila valid, atau otomatis memakai model bawaan bila rusak/kosong. */
export function muatModelMamdaniDenganFallback(mentah: unknown): ModelMamdani {
  return periksaModelMamdani(mentah)?.model ?? buatModelMamdaniDefault()
}

export async function simpanModelMamdani(model: ModelMamdani): Promise<boolean> {
  if (!validasiModelMamdani(model).valid) return false
  const rek: RekamanModelMamdani = {
    versi: VERSI_MODEL_MAMDANI,
    model: salinModelMamdani(model),
    disimpanPada: Date.now(),
  }
  return (await transaksi('readwrite', (s) => s.put(rek, KUNCI_MODEL_MAMDANI))).ok
}

export async function bacaModelMamdani(): Promise<ModelMamdani> {
  const r = await transaksi<unknown>('readonly', (s) => s.get(KUNCI_MODEL_MAMDANI))
  return r.ok ? muatModelMamdaniDenganFallback(r.nilai) : buatModelMamdaniDefault()
}

export async function hapusModelMamdani(): Promise<boolean> {
  return (await transaksi('readwrite', (s) => s.delete(KUNCI_MODEL_MAMDANI))).ok
}
