import { describe, expect, it } from 'vitest'
import { jalankanPipeline } from '@/engine/pipeline'
import type { Place, Preferensi } from '@/engine/types'
import { BOBOT_DEFAULT } from '@/engine/rules'
import { BATAS_CETAK, HEADER_HASIL, keCsv, namaBerkas, netralkanRumus, susunEkspor } from './ekspor'

const jam = Array.from({ length: 7 }, () => ({ buka: 8 * 60, tutup: 22 * 60 }))
const tempat = (id: number, nama: string, o: Partial<Place> = {}): Place => ({
  id, nama, hargaMin: 10000, hargaMax: 30000, rating: 4.5, jumlahUlasan: 300, lat: -7.78 + id * 0.001, lng: 110.37,
  bisaDiTempat: true, buka24Jam: false, jam, alamat: 'Jl. Contoh', linkMaps: 'https://maps.example/x', ...o,
})
const pref: Preferensi = {
  lokasi: { lat: -7.78, lng: 110.37 }, hari: 2, jamKunjungan: 12 * 60, jamPulang: 14 * 60,
  hargaMin: 5000, hargaMaks: 50000, jarakMaksKm: 0, bobot: { ...BOBOT_DEFAULT },
}

describe('ekspor', () => {
  const places = [tempat(2, 'Kedai A'), tempat(3, 'Kedai "B", enak'), tempat(4, '=HYPERLINK("x")', { linkMaps: 'javascript:alert(1)', alamat: 'Baris 1\nBaris 2' })]
  const hasil = jalankanPipeline(places, pref)
  const t = susunEkspor(pref, hasil, places.length, Date.UTC(2026, 11, 1, 3, 0, 0))

  it('jumlah kolom tiap baris = jumlah header; satu baris per hasil', () => {
    expect(t.baris).toHaveLength(hasil.peringkat.length)
    for (const r of t.baris) expect(r).toHaveLength(HEADER_HASIL.length)
  })
  it('memuat preferensi yang dipakai (bobot, harga, waktu, lokasi)', () => {
    const peta = new Map(t.preferensi)
    expect(peta.get('Bobot Harga (%)')).toBe(BOBOT_DEFAULT.harga)
    expect(peta.get('Bobot Popularitas (%)')).toBe(BOBOT_DEFAULT.popularitas)
    expect(peta.get('Harga maksimum (Rp)')).toBe(50000)
    expect(peta.get('Hari kunjungan')).toBe('Rabu')
    expect(peta.get('Jam kunjungan')).toBe('12:00')
    expect(peta.get('Jumlah tempat di data')).toBe(3)
  })
  it('skor dan derajat tiap kriteria sama dengan rincian engine', () => {
    for (const [i, r] of hasil.peringkat.entries()) {
      const b = t.baris[i]
      expect(b[0]).toBe(r.peringkat)
      expect(b[2]).toBeCloseTo(r.rincian.skor, 2)
      expect(b[9]).toBeCloseTo(r.rincian.keanggotaan.harga.baik, 4)
      expect(b[12]).toBeCloseTo(r.rincian.keanggotaan.popularitas.baik, 4)
    }
  })
  it('tautan non-http dibuang dari ekspor', () => {
    const baris = t.baris.find((r) => String(r[1]).startsWith('=HYPERLINK'))
    expect(baris?.[HEADER_HASIL.length - 1]).toBe('')
  })
  it('CSV: BOM, CRLF, kutip digandakan, rumus dinetralkan, baris berbaris-baru diberi kutip', () => {
    const csv = keCsv(t)
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(csv).toContain('"Kedai ""B"", enak"')
    expect(csv).toContain(`'=HYPERLINK`)
    expect(csv).not.toMatch(/,=HYPERLINK/)
    expect(csv).toContain('"Baris 1\nBaris 2"')
    expect(csv).toContain('# Bobot Harga (%),35')
    expect(csv.split('\r\n').filter((l) => l.startsWith('Peringkat,Nama'))).toHaveLength(1)
  })
  it('netralkanRumus hanya mengubah awalan berbahaya', () => {
    expect(netralkanRumus('=1+1')).toBe("'=1+1")
    expect(netralkanRumus('-5')).toBe("'-5")
    expect(netralkanRumus('Kopi')).toBe('Kopi')
  })
  it('nama berkas memakai tanggal-jam lokal', () => {
    expect(namaBerkas('csv', new Date(2026, 11, 1, 9, 5).getTime())).toBe('ridgepoint-hasil-20261201-0905.csv')
  })
  it('batas cetak wajar', () => { expect(BATAS_CETAK).toBeGreaterThan(0) })
})
