// Status lokasi: titik pilihan pengguna (peta/manual) selalu menang atas GPS, sampai "Ulang".
import { koordinatValid } from '@/engine/geo'
import type { LatLng } from '@/engine/types'

export type SumberLokasi = 'gps' | 'peta' | 'manual'
export type StatusGps = 'diam' | 'mencari' | 'gagal'

export interface StateLokasi {
  lokasi: LatLng | null
  sumber: SumberLokasi | null
  /** true bila pengguna sudah memilih sendiri; hasil GPS yang datang kemudian diabaikan. */
  dikunci: boolean
  gps: StatusGps
  pesanGps: string | null
}

export type AksiLokasi =
  | { tipe: 'gps_mulai' }
  | { tipe: 'gps_berhasil'; lokasi: LatLng }
  | { tipe: 'gps_gagal'; pesan: string }
  | { tipe: 'pilih'; lokasi: LatLng; sumber: 'peta' | 'manual' }
  | { tipe: 'ulang' }

export const LOKASI_AWAL: StateLokasi = { lokasi: null, sumber: null, dikunci: false, gps: 'diam', pesanGps: null }

export function lokasiReducer(s: StateLokasi, a: AksiLokasi): StateLokasi {
  switch (a.tipe) {
    case 'gps_mulai':
      return { ...s, gps: 'mencari', pesanGps: null }
    case 'gps_berhasil':
      // Terlambat setelah pengguna memilih sendiri: abaikan titiknya, hanya selesaikan status.
      if (s.dikunci || !koordinatValid(a.lokasi.lat, a.lokasi.lng)) return { ...s, gps: 'diam' }
      return { ...s, lokasi: a.lokasi, sumber: 'gps', gps: 'diam', pesanGps: null }
    case 'gps_gagal':
      // Galat terlambat setelah pengguna memilih sendiri tidak relevan lagi.
      if (s.dikunci) return { ...s, gps: 'diam' }
      return { ...s, gps: 'gagal', pesanGps: a.pesan }
    case 'pilih':
      return { lokasi: a.lokasi, sumber: a.sumber, dikunci: true, gps: 'diam', pesanGps: null }
    case 'ulang':
      return { ...LOKASI_AWAL }
  }
}

/** Pesan ramah untuk galat Geolocation (kode 1 ditolak, 2 tak tersedia, 3 timeout). */
export function pesanGalatGps(kode: number | 'tidak_didukung'): string {
  const jalan = 'Kamu tetap bisa klik titik di peta atau mengisi koordinat manual.'
  if (kode === 'tidak_didukung') return `Peramban ini tidak mendukung GPS. ${jalan}`
  if (kode === 1) return `Izin lokasi ditolak, jadi lokasimu belum bisa dibaca otomatis. ${jalan}`
  if (kode === 3) return `Pencarian lokasi terlalu lama (lebih dari 10 detik). Coba lagi atau gunakan cara lain. ${jalan}`
  return `Lokasimu tidak bisa ditentukan saat ini. ${jalan}`
}
