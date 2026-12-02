import { afterEach, describe, expect, it } from 'vitest'
import { MODEL_MAMDANI_DEFAULT, jalankanSpk, salinModelMamdani } from '@/engine'
import { KANDIDAT_ACUAN } from '@/engine/testutil'
import {
  KUNCI_MODEL_MAMDANI,
  KUNCI_REKAMAN,
  NAMA_STORE,
  VERSI_MODEL_MAMDANI,
  VERSI_REKAMAN,
  bacaModelMamdani,
  bacaRekaman,
  hapusModelMamdani,
  muatModelMamdaniDenganFallback,
  periksaModelMamdani,
  periksaRekaman,
  pulihkanKandidat,
  simpanModelMamdani,
  simpanRekaman,
} from './simpanLokal'
import type { Kandidat } from './types'

const k = (id: number, o: Record<string, unknown> = {}): Kandidat => ({
  id,
  kode: `A${id}`,
  nama: `Kandidat ${id}`,
  ipk: 3.75,
  nilaiTesTeknis: 88,
  nilaiMicroteaching: 82,
  bebanSks: 18,
  ...o,
} as Kandidat)

describe('pulihkanKandidat (data dari IndexedDB tidak dipercaya)', () => {
  it('data wajar diterima apa adanya', () => {
    const d = [k(1), k(2)]
    expect(pulihkanKandidat(d)).toEqual(d)
  })

  it('bukan array / kosong / bukan objek -> null', () => {
    expect(pulihkanKandidat(null)).toBeNull()
    expect(pulihkanKandidat([])).toBeNull()
    expect(pulihkanKandidat([1])).toBeNull()
    expect(pulihkanKandidat('x')).toBeNull()
  })

  it('bidang salah tipe / di luar rentang / id atau kode ganda -> null', () => {
    expect(pulihkanKandidat([k(1, { nama: 5 })])).toBeNull()
    expect(pulihkanKandidat([k(1, { kode: '' })])).toBeNull()
    expect(pulihkanKandidat([k(1, { ipk: 4.5 })])).toBeNull()
    expect(pulihkanKandidat([k(1, { ipk: NaN })])).toBeNull()
    expect(pulihkanKandidat([k(1, { nilaiTesTeknis: 105 })])).toBeNull()
    expect(pulihkanKandidat([k(1, { nilaiMicroteaching: -1 })])).toBeNull()
    expect(pulihkanKandidat([k(1, { bebanSks: 18.5 })])).toBeNull()
    expect(pulihkanKandidat([k(1, { bebanSks: -2 })])).toBeNull()
    expect(pulihkanKandidat([k(1), k(1)])).toBeNull()
    expect(pulihkanKandidat([k(1, { kode: 'A1' }), k(2, { kode: 'a1' })])).toBeNull()
  })

  it('rekaman: versi lain atau tanpa nama -> null, kuota fallback 1 bila tidak valid', () => {
    const ok = { versi: VERSI_REKAMAN, nama: 'a.xlsx', kandidat: [k(1)], kuotaLolos: 2, disimpanPada: 1 }
    expect(periksaRekaman(ok)?.kandidat).toHaveLength(1)
    expect(periksaRekaman(ok)?.kuotaLolos).toBe(2)
    expect(periksaRekaman({ ...ok, kuotaLolos: 0 })?.kuotaLolos).toBe(1)
    expect(periksaRekaman({ ...ok, versi: 99 })).toBeNull()
    expect(periksaRekaman({ ...ok, nama: 1 })).toBeNull()
    expect(periksaRekaman(null)).toBeNull()
  })
})

function pasangMockIndexedDb() {
  const stores = new Map<string, Map<string, unknown>>([[NAMA_STORE, new Map()]])
  const asli = (globalThis as { indexedDB?: unknown }).indexedDB

  const fakeIdb = {
    open: () => {
      const req: {
        result?: unknown
        onupgradeneeded?: () => void
        onsuccess?: () => void
      } = {}
      const db = {
        objectStoreNames: { contains: (n: string) => stores.has(n) },
        createObjectStore: (n: string) => {
          stores.set(n, new Map())
        },
        close: () => {},
        transaction: (name: string) => {
          const map = stores.get(name) ?? new Map<string, unknown>()
          const tx: { oncomplete?: () => void; objectStore: () => unknown } = {
            objectStore: () => ({
              put: (val: unknown, key: string) => {
                map.set(key, val)
                const op = { result: key }
                queueMicrotask(() => tx.oncomplete?.())
                return op
              },
              get: (key: string) => {
                const op = { result: map.get(key) }
                queueMicrotask(() => tx.oncomplete?.())
                return op
              },
              delete: (key: string) => {
                map.delete(key)
                const op = { result: undefined }
                queueMicrotask(() => tx.oncomplete?.())
                return op
              },
            }),
          }
          return tx
        },
      }
      req.result = db
      queueMicrotask(() => {
        req.onupgradeneeded?.()
        req.onsuccess?.()
      })
      return req
    },
  }

  ;(globalThis as { indexedDB?: unknown }).indexedDB = fakeIdb
  return {
    stores,
    pulihkan: () => {
      if (asli === undefined) delete (globalThis as { indexedDB?: unknown }).indexedDB
      else (globalThis as { indexedDB?: unknown }).indexedDB = asli
    },
  }
}

describe('simpan, muat, fallback, dan pulihkan ModelMamdani lokal', () => {
  let bersihkan: (() => void) | null = null

  afterEach(() => {
    bersihkan?.()
    bersihkan = null
  })

  it('periksaModelMamdani menolak versi salah atau data rusak dan muatModelMamdaniDenganFallback jatuh ke bawaan', () => {
    const kustom = salinModelMamdani(MODEL_MAMDANI_DEFAULT)
    kustom.input[0].himpunan[0].b = 3.5

    const valid = periksaModelMamdani({
      versi: VERSI_MODEL_MAMDANI,
      model: kustom,
      disimpanPada: 1000,
    })
    expect(valid?.model.input[0].himpunan[0].b).toBe(3.5)

    expect(periksaModelMamdani(null)).toBeNull()
    expect(periksaModelMamdani({ versi: 999, model: kustom, disimpanPada: 1000 })).toBeNull()

    const rusak = salinModelMamdani(MODEL_MAMDANI_DEFAULT)
    rusak.input[0].himpunan[0].a = 3.9
    rusak.input[0].himpunan[0].b = 3.2
    expect(
      periksaModelMamdani({ versi: VERSI_MODEL_MAMDANI, model: rusak, disimpanPada: 1000 }),
    ).toBeNull()

    expect(muatModelMamdaniDenganFallback({ versi: 99, model: rusak, disimpanPada: 1 })).toEqual(
      MODEL_MAMDANI_DEFAULT,
    )
    expect(muatModelMamdaniDenganFallback(undefined)).toEqual(MODEL_MAMDANI_DEFAULT)
  })

  it('simpan -> muat -> jalankanSpk memakai model tersimpan, tanpa mengganggu kunci rekaman kandidat', async () => {
    const mock = pasangMockIndexedDb()
    bersihkan = mock.pulihkan

    await simpanRekaman('contoh.xlsx', [k(1)], 1)
    const kustom = salinModelMamdani(MODEL_MAMDANI_DEFAULT)
    // Ubah parameter output Layak agar hasil Mamdani berubah terukur
    kustom.output.himpunan[2] = { id: 'layak', label: 'Layak', tipe: 'tri', a: 60, b: 78, c: 92 }

    expect(await simpanModelMamdani(kustom)).toBe(true)

    const map = mock.stores.get(NAMA_STORE)!
    expect(map.has(KUNCI_REKAMAN)).toBe(true)
    expect(map.has(KUNCI_MODEL_MAMDANI)).toBe(true)

    const termuat = await bacaModelMamdani()
    expect(termuat.output.himpunan[2]).toEqual(kustom.output.himpunan[2])

    const hasilBawaan = jalankanSpk(KANDIDAT_ACUAN)
    const hasilKustom = jalankanSpk(KANDIDAT_ACUAN, { modelMamdani: termuat })
    expect(hasilKustom.mamdani.rincian[1].skor).not.toBeCloseTo(
      hasilBawaan.mamdani.rincian[1].skor,
      4,
    )

    // Data rusak pada kunci model -> otomatis kembali ke bawaan
    map.set(KUNCI_MODEL_MAMDANI, { versi: VERSI_MODEL_MAMDANI, model: { rusak: true }, disimpanPada: 1 })
    expect(await bacaModelMamdani()).toEqual(MODEL_MAMDANI_DEFAULT)

    // Pulihkan bawaan -> kunci model dihapus, rekaman kandidat tetap aman
    await simpanModelMamdani(kustom)
    expect(await hapusModelMamdani()).toBe(true)
    expect(await bacaModelMamdani()).toEqual(MODEL_MAMDANI_DEFAULT)
    expect((await bacaRekaman())?.nama).toBe('contoh.xlsx')

    // Model invalid ditolak saat menyimpan
    const invalid = salinModelMamdani(MODEL_MAMDANI_DEFAULT)
    invalid.output.himpunan[0].d = 0
    expect(await simpanModelMamdani(invalid)).toBe(false)
  })
})
