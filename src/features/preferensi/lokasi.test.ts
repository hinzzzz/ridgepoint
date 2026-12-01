import { describe, expect, it } from 'vitest'
import { LOKASI_AWAL, lokasiReducer, pesanGalatGps, type StateLokasi } from './lokasi'

const A = { lat: -7.8, lng: 110.37 }
const B = { lat: -7.75, lng: 110.4 }

describe('lokasiReducer', () => {
  it('GPS berhasil mengisi lokasi saat belum ada pilihan pengguna', () => {
    let s = lokasiReducer(LOKASI_AWAL, { tipe: 'gps_mulai' })
    expect(s.gps).toBe('mencari')
    s = lokasiReducer(s, { tipe: 'gps_berhasil', lokasi: A })
    expect(s).toMatchObject({ lokasi: A, sumber: 'gps', gps: 'diam', dikunci: false })
  })
  it('titik pilihan pengguna menang atas GPS yang datang terlambat', () => {
    let s = lokasiReducer(LOKASI_AWAL, { tipe: 'gps_mulai' })
    s = lokasiReducer(s, { tipe: 'pilih', lokasi: B, sumber: 'peta' })
    s = lokasiReducer(s, { tipe: 'gps_berhasil', lokasi: A })
    expect(s.lokasi).toEqual(B)
    expect(s.sumber).toBe('peta')
    expect(s.gps).toBe('diam')
  })
  it('input manual juga mengunci; GPS gagal terlambat tidak menghapus pilihan', () => {
    let s = lokasiReducer(LOKASI_AWAL, { tipe: 'pilih', lokasi: B, sumber: 'manual' })
    s = lokasiReducer(s, { tipe: 'gps_gagal', pesan: 'x' })
    expect(s.lokasi).toEqual(B)
    expect(s.dikunci).toBe(true)
    expect(s.gps).toBe('diam')
    expect(s.pesanGps).toBeNull()
  })
  it('Ulang menghapus pilihan dan GPS boleh mengisi lagi', () => {
    let s: StateLokasi = lokasiReducer(LOKASI_AWAL, { tipe: 'pilih', lokasi: B, sumber: 'peta' })
    s = lokasiReducer(s, { tipe: 'ulang' })
    expect(s).toEqual(LOKASI_AWAL)
    s = lokasiReducer(s, { tipe: 'gps_berhasil', lokasi: A })
    expect(s.lokasi).toEqual(A)
  })
  it('GPS dengan koordinat tidak valid diabaikan', () => {
    const s = lokasiReducer(LOKASI_AWAL, { tipe: 'gps_berhasil', lokasi: { lat: 200, lng: 0 } })
    expect(s.lokasi).toBeNull()
  })
  it('pesan galat GPS ramah dan menyebut jalan lain', () => {
    for (const k of [1, 2, 3, 'tidak_didukung'] as const) expect(pesanGalatGps(k)).toMatch(/peta/)
    expect(pesanGalatGps(1)).toMatch(/ditolak/)
    expect(pesanGalatGps(3)).toMatch(/terlalu lama/)
  })
})
