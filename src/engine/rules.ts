import { VARIABEL, type Bobot, type Konsekuen, type Status, type Variabel } from './types'

export const BOBOT_DEFAULT: Bobot = { harga: 35, jarak: 30, jam: 20, popularitas: 15 }
/** Konsekuen = TINGGI bila jumlah bobot variabel BAIK >= ambang ini (bobot dinormalkan ke total 100). */
export const AMBANG_TINGGI = 50

export interface Rule {
  /** 1..16. R1 = semua BAIK, R16 = semua BURUK (urutan harga, jarak, jam, popularitas). */
  id: number
  kondisi: Record<Variabel, Status>
  /** Jumlah bobot (dinormalkan, total 100) variabel berstatus BAIK. */
  bobotBaik: number
  konsekuen: Konsekuen
}

/**
 * Menormalkan bobot ke total 100. Bobot negatif/NaN dianggap 0; bila total 0, memakai BOBOT_DEFAULT.
 */
export function normalisasiBobot(b: Bobot): Bobot {
  const bersih = (x: number) => (Number.isFinite(x) && x > 0 ? x : 0)
  const w = { harga: bersih(b.harga), jarak: bersih(b.jarak), jam: bersih(b.jam), popularitas: bersih(b.popularitas) }
  const total = w.harga + w.jarak + w.jam + w.popularitas
  if (total === 0) return { ...BOBOT_DEFAULT }
  const k = 100 / total
  return { harga: w.harga * k, jarak: w.jarak * k, jam: w.jam * k, popularitas: w.popularitas * k }
}

/** Membangun 16 aturan (semua kombinasi BAIK/BURUK) dari bobot pengguna. */
export function bangunAturan(bobot: Bobot): Rule[] {
  const w = normalisasiBobot(bobot)
  const aturan: Rule[] = []
  for (let i = 0; i < 16; i++) {
    const kondisi = {} as Record<Variabel, Status>
    let bobotBaik = 0
    VARIABEL.forEach((v, k) => {
      const baik = ((i >> (3 - k)) & 1) === 0
      kondisi[v] = baik ? 'BAIK' : 'BURUK'
      if (baik) bobotBaik += w[v]
    })
    // toleransi kecil agar 50 hasil normalisasi (mis. 49,9999999) tidak salah masuk RENDAH
    const konsekuen: Konsekuen = bobotBaik >= AMBANG_TINGGI - 1e-9 ? 'TINGGI' : 'RENDAH'
    aturan.push({ id: i + 1, kondisi, bobotBaik, konsekuen })
  }
  return aturan
}
