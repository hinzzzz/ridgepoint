import { KODE_KRITERIA, type BobotKriteria } from '@/engine'
import { BOBOT_TETAP, KRITERIA, type KodeKriteria } from '@/lib/kriteria'

export const TOTAL_BOBOT = 100
export const BOBOT_MIN = 5
export const BOBOT_MAKS = TOTAL_BOBOT - BOBOT_MIN * (KODE_KRITERIA.length - 1)

export const BOBOT_PERSEN_DEFAULT: BobotKriteria = {
  C1: Math.round(BOBOT_TETAP.C1 * 100),
  C2: Math.round(BOBOT_TETAP.C2 * 100),
  C3: Math.round(BOBOT_TETAP.C3 * 100),
  C4: Math.round(BOBOT_TETAP.C4 * 100),
}

export const LABEL_KRITERIA: Record<KodeKriteria, string> = {
  C1: KRITERIA[0].namaPendek,
  C2: KRITERIA[1].namaPendek,
  C3: KRITERIA[2].namaPendek,
  C4: KRITERIA[3].namaPendek,
}

export const totalBobotPersen = (b: BobotKriteria): number =>
  KODE_KRITERIA.reduce((s, k) => s + b[k], 0)

export function bobotPersenValid(b: BobotKriteria): boolean {
  return (
    KODE_KRITERIA.every((k) => Number.isInteger(b[k]) && b[k] >= BOBOT_MIN) &&
    totalBobotPersen(b) === TOTAL_BOBOT
  )
}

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
  for (let i = 0; sisa > 0 && i < hasil.length; i++) {
    const ruang = (batas ? batas[i] : Infinity) - hasil[i]
    const tambah = Math.min(ruang, sisa)
    hasil[i] += tambah
    sisa -= tambah
  }
  return hasil
}

/**
 * Mengubah satu slider bobot (total selalu 100%, minimum 5% per kriteria).
 */
export function ubahBobotPersen(bobot: BobotKriteria, kunci: KodeKriteria, nilaiBaru: number): BobotKriteria {
  const awal = bobotPersenValid(bobot) ? bobot : { ...BOBOT_PERSEN_DEFAULT }
  const nilai = Math.min(
    BOBOT_MAKS,
    Math.max(BOBOT_MIN, Math.round(Number.isFinite(nilaiBaru) ? nilaiBaru : awal[kunci])),
  )
  const delta = nilai - awal[kunci]
  if (delta === 0) return { ...awal }
  const lain = KODE_KRITERIA.filter((k) => k !== kunci)
  const hasil: BobotKriteria = { ...awal, [kunci]: nilai }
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

export function persenKeDesimal(b: BobotKriteria): BobotKriteria {
  const total = totalBobotPersen(b) || 100
  return {
    C1: b.C1 / total,
    C2: b.C2 / total,
    C3: b.C3 / total,
    C4: b.C4 / total,
  }
}

export function desimalKePersen(b: BobotKriteria): BobotKriteria {
  const raw = KODE_KRITERIA.map((k) => Math.max(0, b[k]))
  const dibagi = bagi(TOTAL_BOBOT, raw)
  return { C1: dibagi[0], C2: dibagi[1], C3: dibagi[2], C4: dibagi[3] }
}

export function ringkasanBobotPersen(b: BobotKriteria): string {
  return KODE_KRITERIA.map((k) => `${k} ${LABEL_KRITERIA[k]} ${b[k]}%`).join(' · ')
}
