import type { Kandidat } from '@/data/types'
import {
  KODE_KRITERIA,
  jalankanSpk,
  type BarisKonsensus,
  type BobotKriteria,
  type HasilSpk,
  type IdMetode,
  type MatriksAhp,
  type ModelMamdani,
} from '@/engine'
import { persenKeDesimal, ubahBobotPersen } from '../pengaturan/bobot'

export const LABEL_METODE: Record<IdMetode, string> = {
  saw: 'SAW',
  wp: 'WP',
  ahp: 'AHP',
  topsis: 'TOPSIS',
  sugeno: 'Fuzzy Sugeno',
  mamdani: 'Fuzzy Mamdani',
}

export const DAFTAR_METODE: readonly IdMetode[] = ['saw', 'wp', 'ahp', 'topsis', 'sugeno', 'mamdani']

export const fmtAngka = (n: number, digit = 4): string =>
  Number.isFinite(n) ? n.toFixed(digit).replace('.', ',') : '–'

export const fmtSkorFuzzy = (n: number): string =>
  Number.isFinite(n) ? n.toFixed(2).replace('.', ',') : '–'

export interface InfoBedaUrutan {
  samaSemua: boolean
  metodeBerbeda: IdMetode[]
  urutanKonsensus: string[]
  urutanPerMetode: { id: IdMetode; label: string; kodeUrutan: string[]; samaDenganKonsensus: boolean }[]
}

export function deteksiBedaUrutan(hasil: HasilSpk): InfoBedaUrutan {
  const urutanKonsensus = hasil.konsensus.map((k) => k.kandidat.kode)
  const urutanPerMetode = DAFTAR_METODE.map((id) => {
    const kodeUrutan = hasil[id].hasil.map((h) => h.kandidat.kode)
    const samaDenganKonsensus =
      kodeUrutan.length === urutanKonsensus.length &&
      kodeUrutan.every((kode, i) => kode === urutanKonsensus[i])
    return { id, label: LABEL_METODE[id], kodeUrutan, samaDenganKonsensus }
  })
  const metodeBerbeda = urutanPerMetode.filter((m) => !m.samaDenganKonsensus).map((m) => m.id)
  return {
    samaSemua: metodeBerbeda.length === 0,
    metodeBerbeda,
    urutanKonsensus,
    urutanPerMetode,
  }
}

export interface PerubahanKonsensus {
  id: number
  awal: number
  baru: number
  /** > 0 berarti peringkat naik (lebih baik). */
  selisih: number
}

export function bandingkanKonsensus(
  awal: readonly BarisKonsensus[],
  baru: readonly BarisKonsensus[],
): Map<number, PerubahanKonsensus> {
  const petaAwal = new Map<number, number>(awal.map((b) => [b.kandidat.id, b.peringkat]))
  const out = new Map<number, PerubahanKonsensus>()
  for (const b of baru) {
    const a = petaAwal.get(b.kandidat.id)
    if (a !== undefined) {
      out.set(b.kandidat.id, { id: b.kandidat.id, awal: a, baru: b.peringkat, selisih: a - b.peringkat })
    }
  }
  return out
}

export interface SkenarioSensitivitas {
  label: string
  bobotPersen: BobotKriteria
  samaDenganAwal: boolean
  urutanKode: string[]
}

export interface RingkasanSensitivitas {
  stabil: boolean
  skenario: SkenarioSensitivitas[]
}

export function ujiSensitivitas(
  kandidat: readonly Kandidat[],
  bobotAwalPersen: BobotKriteria,
  matriksAhp: MatriksAhp,
  kuotaLolos: number,
  awal: readonly BarisKonsensus[],
  delta = 10,
  modelMamdani?: ModelMamdani,
): RingkasanSensitivitas {
  const urutanAwal = awal.map((b) => b.kandidat.kode)
  const dilihat = new Set<string>([JSON.stringify(bobotAwalPersen)])
  const skenario: SkenarioSensitivitas[] = []

  for (const k of KODE_KRITERIA) {
    for (const d of [delta, -delta]) {
      const baruPersen = ubahBobotPersen(bobotAwalPersen, k, bobotAwalPersen[k] + d)
      const kunci = JSON.stringify(baruPersen)
      if (dilihat.has(kunci)) continue
      dilihat.add(kunci)
      const h = jalankanSpk(kandidat, {
        bobot: persenKeDesimal(baruPersen),
        matriksAhp,
        kuotaLolos,
        modelMamdani,
      })
      const urutanKode = h.konsensus.map((b) => b.kandidat.kode)
      const samaDenganAwal =
        urutanKode.length === urutanAwal.length && urutanKode.every((x, i) => x === urutanAwal[i])
      skenario.push({
        label: `${k} ${d > 0 ? '+' : '−'}${delta}%`,
        bobotPersen: baruPersen,
        samaDenganAwal,
        urutanKode,
      })
    }
  }

  return {
    stabil: skenario.every((s) => s.samaDenganAwal),
    skenario,
  }
}
