import { KANDIDAT_CONTOH } from '@/data/contoh'
import type { Kandidat } from '@/data/types'

export const KANDIDAT_ACUAN: readonly Kandidat[] = KANDIDAT_CONTOH.map((k, i) => ({
  id: i + 9,
  kode: k.kode,
  nama: k.nama,
  ipk: k.ipk,
  nilaiTesTeknis: k.nilaiTesTeknis,
  nilaiMicroteaching: k.nilaiMicroteaching,
  bebanSks: k.bebanSks,
}))

export function buatKandidat(o: Partial<Kandidat> & { id: number; kode: string; nama: string }): Kandidat {
  return {
    ipk: 3.5,
    nilaiTesTeknis: 80,
    nilaiMicroteaching: 80,
    bebanSks: 18,
    ...o,
  }
}
