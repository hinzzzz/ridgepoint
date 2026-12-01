// Tipe bersama mesin. TypeScript murni: tanpa React/DOM.

/** Indeks hari: 0 = Senin … 6 = Minggu (urutan kolom di berkas Excel). */
export type Hari = 0 | 1 | 2 | 3 | 4 | 5 | 6
export const NAMA_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const

/** Jam buka satu hari, dalam menit sejak 00:00 (0–1440). Tutup <= buka berarti tutup lewat tengah malam. */
export interface JamBuka {
  buka: number
  tutup: number
}

export interface Place {
  /** Nomor baris di berkas Excel (header = baris 1), juga menjadi id unik. */
  id: number
  nama: string
  hargaMin: number
  hargaMax: number
  rating: number
  jumlahUlasan: number
  lat: number
  lng: number
  bisaDiTempat: boolean
  buka24Jam: boolean
  /** 7 elemen (Senin…Minggu); null = tutup sepanjang hari. */
  jam: (JamBuka | null)[]
  alamat: string
  linkMaps: string
}

export interface LatLng {
  lat: number
  lng: number
}

export interface Bobot {
  harga: number
  jarak: number
  jam: number
  popularitas: number
}

export interface Preferensi {
  lokasi: LatLng
  hari: Hari
  /** Menit sejak 00:00. */
  jamKunjungan: number
  /** Menit sejak 00:00; lebih kecil dari jamKunjungan = pulang lewat tengah malam. */
  jamPulang: number
  hargaMin: number
  hargaMaks: number
  /** 0 = tanpa batas (pakai jarak terjauh antar kandidat). */
  jarakMaksKm: number
  bobot: Bobot
}

export type Variabel = 'harga' | 'jarak' | 'jam' | 'popularitas'
export const VARIABEL: readonly Variabel[] = ['harga', 'jarak', 'jam', 'popularitas']
export type Status = 'BAIK' | 'BURUK'
export type Konsekuen = 'TINGGI' | 'RENDAH'
