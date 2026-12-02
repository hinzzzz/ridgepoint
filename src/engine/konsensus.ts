import type { Kandidat } from '@/data/types'
import { KUOTA_DEFAULT } from '@/lib/kriteria'
import { hitungAhp, type HasilAhp } from './ahp'
import { konversiMatriksX } from './bobot'
import { hitungMamdani, hitungSugeno, type HasilMamdani, type HasilSugeno } from './fuzzy'
import { hitungSaw, type HasilSaw } from './saw'
import { hitungTopsis, type HasilTopsis } from './topsis'
import type { BarisSkorKonversi, HasilPeringkat, IdMetode, OpsiSpk, StatusKelulusan } from './types'
import { hitungWp, type HasilWp } from './wp'

export interface RingkasanMetodeKandidat {
  nilai: number
  peringkat: number
}

export interface BarisKonsensus {
  kandidat: Kandidat
  metode: Record<IdMetode, RingkasanMetodeKandidat>
  rataRataPeringkat: number
  peringkat: number
  status: StatusKelulusan
}

export interface KumpulanHasilMetode {
  saw: HasilSaw
  wp: HasilWp
  ahp: HasilAhp
  topsis: HasilTopsis
  sugeno: HasilSugeno
  mamdani: HasilMamdani
}

export interface HasilSpk extends KumpulanHasilMetode {
  skorKonversi: BarisSkorKonversi[]
  kuotaLolos: number
  konsensus: BarisKonsensus[]
}

const EPS = 1e-12

function indeksHasil(daftar: readonly HasilPeringkat[]): Map<Kandidat, RingkasanMetodeKandidat> {
  return new Map(daftar.map((h) => [h.kandidat, { nilai: h.nilai, peringkat: h.peringkat }]))
}

export function normalisasiKuota(kuota?: number): number {
  return typeof kuota === 'number' && Number.isFinite(kuota) && kuota >= 1
    ? Math.floor(kuota)
    : KUOTA_DEFAULT
}

/**
 * Menggabungkan peringkat keenam metode menjadi peringkat konsensus.
 * Urutan berdasarkan rata-rata peringkat (terkecil terbaik); seri diselesaikan
 * dengan nilai TOPSIS tertinggi lalu nama kandidat A–Z.
 */
export function hitungKonsensus(
  kandidat: readonly Kandidat[],
  metodeHasil: KumpulanHasilMetode,
  kuotaMasukan?: number,
): BarisKonsensus[] {
  const kuota = normalisasiKuota(kuotaMasukan)
  if (kandidat.length === 0) return []

  const pSaw = indeksHasil(metodeHasil.saw.hasil)
  const pWp = indeksHasil(metodeHasil.wp.hasil)
  const pAhp = indeksHasil(metodeHasil.ahp.hasil)
  const pTopsis = indeksHasil(metodeHasil.topsis.hasil)
  const pSugeno = indeksHasil(metodeHasil.sugeno.hasil)
  const pMamdani = indeksHasil(metodeHasil.mamdani.hasil)

  const kosong: RingkasanMetodeKandidat = { nilai: 0, peringkat: kandidat.length }

  const mentah = kandidat.map((k) => {
    const m: Record<IdMetode, RingkasanMetodeKandidat> = {
      saw: pSaw.get(k) ?? kosong,
      wp: pWp.get(k) ?? kosong,
      ahp: pAhp.get(k) ?? kosong,
      topsis: pTopsis.get(k) ?? kosong,
      sugeno: pSugeno.get(k) ?? kosong,
      mamdani: pMamdani.get(k) ?? kosong,
    }
    const rataRataPeringkat =
      (m.saw.peringkat + m.wp.peringkat + m.ahp.peringkat + m.topsis.peringkat + m.sugeno.peringkat + m.mamdani.peringkat) / 6
    return { kandidat: k, metode: m, rataRataPeringkat }
  })

  mentah.sort((a, b) => {
    const diffRata = a.rataRataPeringkat - b.rataRataPeringkat
    if (Math.abs(diffRata) > EPS) return diffRata
    const diffTopsis = b.metode.topsis.nilai - a.metode.topsis.nilai
    if (Math.abs(diffTopsis) > EPS) return diffTopsis
    return (
      a.kandidat.nama.localeCompare(b.kandidat.nama, 'id') ||
      a.kandidat.kode.localeCompare(b.kandidat.kode, 'id') ||
      a.kandidat.id - b.kandidat.id
    )
  })

  return mentah.map((b, i) => {
    const peringkat = i + 1
    return {
      ...b,
      peringkat,
      status: peringkat <= kuota ? 'Diterima' : 'Tidak Lolos',
    }
  })
}

/** Menjalankan keenam metode SPK dan menghitung peringkat konsensus beserta status kelulusan. */
export function jalankanSpk(kandidat: readonly Kandidat[], opsi: OpsiSpk = {}): HasilSpk {
  const kuotaLolos = normalisasiKuota(opsi.kuotaLolos)
  const skorKonversi = konversiMatriksX(kandidat)
  const saw = hitungSaw(kandidat, opsi.bobot)
  const wp = hitungWp(kandidat, opsi.bobot)
  const ahp = hitungAhp(kandidat, opsi.matriksAhp)
  const topsis = hitungTopsis(kandidat, opsi.bobot)
  const sugeno = hitungSugeno(kandidat, opsi.bobot)
  const mamdani = hitungMamdani(kandidat, opsi.bobot, opsi.modelMamdani)

  const konsensus = hitungKonsensus(kandidat, { saw, wp, ahp, topsis, sugeno, mamdani }, kuotaLolos)

  return {
    skorKonversi,
    kuotaLolos,
    saw,
    wp,
    ahp,
    topsis,
    sugeno,
    mamdani,
    konsensus,
  }
}
