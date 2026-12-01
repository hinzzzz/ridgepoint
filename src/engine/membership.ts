// Fungsi keanggotaan semua variabel. Semua linier-bahu, nilai selalu di [0, 1].

/** Naik: 0 di x <= a, 1 di x >= b, linier di antaranya. Jika b <= a: fungsi tangga (1 bila x >= b). */
export function naik(x: number, a: number, b: number): number {
  if (b <= a) return x >= b ? 1 : 0
  if (x <= a) return 0
  if (x >= b) return 1
  return (x - a) / (b - a)
}

/** Turun: 1 di x <= a, 0 di x >= b, linier di antaranya. Jika b <= a: tangga (1 bila x <= a). */
export function turun(x: number, a: number, b: number): number {
  if (b <= a) return x <= a ? 1 : 0
  if (x <= a) return 1
  if (x >= b) return 0
  return (b - x) / (b - a)
}

export interface Keanggotaan {
  baik: number
  buruk: number
}

/** Harga relatif terhadap rentang pengguna: MURAH 1 di <= min, 0 di >= maks; MAHAL = 1 - MURAH. */
export function muHarga(harga: number, min: number, maks: number): Keanggotaan {
  const murah = turun(harga, min, maks)
  return { baik: murah, buruk: 1 - murah }
}

/** Jarak relatif terhadap jarak maks: DEKAT 1 di 0 km, 0 di >= jarakMaks; JAUH = 1 - DEKAT. */
export function muJarak(jarakKm: number, jarakMaksKm: number): Keanggotaan {
  const dekat = turun(jarakKm, 0, jarakMaksKm)
  return { baik: dekat, buruk: 1 - dekat }
}

/** Sisa menit: CUKUP naik 60 -> 120 (>= 120 penuh); TERBATAS = 1 - CUKUP (penuh di <= 60). */
export function muJam(sisa: number): Keanggotaan {
  const cukup = naik(sisa, 60, 120)
  return { baik: cukup, buruk: 1 - cukup }
}

/** Rating BAGUS naik 3,5 -> 4,5. */
export const ratingBagus = (r: number): number => naik(r, 3.5, 4.5)
/** Rating BURUK turun 3,0 -> 4,0 (1 di <= 3,0; 0 di >= 4,0). */
export const ratingBuruk = (r: number): number => turun(r, 3.0, 4.0)
/** Ulasan BANYAK naik 100 -> 500. */
export const ulasanBanyak = (n: number): number => naik(n, 100, 500)
/** Ulasan SEDIKIT turun 50 -> 300 (1 di <= 50; 0 di >= 300). */
export const ulasanSedikit = (n: number): number => turun(n, 50, 300)

export interface KeanggotaanPopularitas extends Keanggotaan {
  ratingBagus: number
  ratingBuruk: number
  ulasanBanyak: number
  ulasanSedikit: number
}

/** Popularitas: BAIK = min(rating BAGUS, ulasan BANYAK); BURUK = max(rating BURUK, ulasan SEDIKIT). */
export function muPopularitas(rating: number, ulasan: number): KeanggotaanPopularitas {
  const rb = ratingBagus(rating)
  const rk = ratingBuruk(rating)
  const ub = ulasanBanyak(ulasan)
  const us = ulasanSedikit(ulasan)
  return { baik: Math.min(rb, ub), buruk: Math.max(rk, us), ratingBagus: rb, ratingBuruk: rk, ulasanBanyak: ub, ulasanSedikit: us }
}
