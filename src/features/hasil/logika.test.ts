import { describe, expect, it } from 'vitest'
import { jalankanPipeline } from '@/engine/pipeline'
import { evaluasi } from '@/engine/tsukamoto'
import { bangunAturan } from '@/engine/rules'
import { muHarga, muJam, muJarak, ratingBagus, ratingBuruk, ulasanBanyak, ulasanSedikit } from '@/engine/membership'
import { acak, buatPref, buatTempat, PUSAT } from '@/engine/testutil'
import type { Place } from '@/engine/types'
import {
  alasanSingkat, ambilHalaman, bandingkanPeringkat, bandingkanTeratas, cekStabil, distribusiSkor, formatKm, jadwalHari, kontribusiKriteria,
  labelSisa, langkahFuzzy, statSkor, linkAman, peringkatDenganBobot, saringHasil, snapSheet, statusJam, ukuranHalaman, urutkanTabel, variasiBobot,
} from './logika'

const geser = (km: number) => PUSAT.lat + km / 111.19

function dataAcak(n: number, seed = 7): Place[] {
  const r = acak(seed)
  return Array.from({ length: n }, (_, i) => {
    const hmin = 10000 + Math.floor(r() * 40) * 1000
    return buatTempat({
      id: i + 2, nama: `Tempat ${String.fromCharCode(65 + (i % 26))}${i}`, hargaMin: hmin, hargaMax: hmin + Math.floor(r() * 30) * 1000,
      rating: 2.5 + r() * 2.5, jumlahUlasan: Math.floor(r() * 900), lat: geser((r() - 0.5) * 8), lng: PUSAT.lng + (r() - 0.5) / 20,
      alamat: i % 3 === 0 ? 'Jl. Kaliurang' : 'Jl. Malioboro',
    })
  })
}
const places = dataAcak(60)
const pref = buatPref({ jarakMaksKm: 0, hargaMaks: 80000 })
const hasil = jalankanPipeline(places, pref)

describe('langkahFuzzy: angka identik dengan engine', () => {
  it('menunjuk objek aturan yang sama dan nilai skor yang sama (bukan hitungan ulang)', () => {
    for (const t of hasil.peringkat) {
      const l = langkahFuzzy(t, pref, hasil.jarakMaksEfektifKm)
      expect(l.aturan).toBe(t.rincian.aturan)
      expect(l.skor).toBe(t.rincian.skor)
      expect(l.zStar).toBe(t.rincian.zStar)
      expect(l.sumAlpha).toBe(t.rincian.sumAlpha)
      expect(l.sumAlphaZ).toBe(t.rincian.sumAlphaZ)
      expect(l.aturan).toHaveLength(16)
    }
  })
  it('engine dijalankan ulang dari masukan mentah menghasilkan rincian yang persis sama', () => {
    const aturan = bangunAturan(pref.bobot)
    for (const t of hasil.peringkat.slice(0, 20)) {
      const ulang = evaluasi(
        { harga: (t.place.hargaMin + t.place.hargaMax) / 2, jarakKm: t.jarakKm, sisaMenit: t.sisaMenit, rating: t.place.rating, ulasan: t.place.jumlahUlasan },
        { hargaMin: pref.hargaMin, hargaMaks: pref.hargaMaks, jarakMaksKm: hasil.jarakMaksEfektifKm }, aturan,
      )
      expect(ulang).toEqual(t.rincian)
    }
  })
  it('baris tabel 16 aturan menjumlah ke sum alpha, sum alpha*z, dan z* yang ditampilkan', () => {
    const t = hasil.peringkat[0]
    const l = langkahFuzzy(t, pref, hasil.jarakMaksEfektifKm)
    const sa = l.aturan.reduce((s, a) => s + a.alpha, 0)
    const saz = l.aturan.reduce((s, a) => s + a.alphaZ, 0)
    expect(sa).toBeCloseTo(l.sumAlpha, 12)
    expect(saz).toBeCloseTo(l.sumAlphaZ, 12)
    expect(saz / sa).toBeCloseTo(l.zStar, 12)
    expect(l.zStar * 100).toBeCloseTo(l.skor, 10)
    for (const a of l.aturan) expect(a.alpha).toBe(Math.min(a.mu.harga, a.mu.jarak, a.mu.jam, a.mu.popularitas))
  })
  it('derajat pada grafik = derajat rincian; kurva = fungsi keanggotaan engine; derajat pada nilai = nilai kurva', () => {
    const t = hasil.peringkat[3]
    const k = t.rincian.keanggotaan
    const l = langkahFuzzy(t, pref, hasil.jarakMaksEfektifKm)
    const g = Object.fromEntries(l.grafik.map((x) => [x.id, x]))
    expect(g.harga.derajat).toEqual([k.harga.baik, k.harga.buruk])
    expect(g.jarak.derajat).toEqual([k.jarak.baik, k.jarak.buruk])
    expect(g.jam.derajat).toEqual([k.jam.baik, k.jam.buruk])
    expect(g.rating.derajat).toEqual([k.popularitas.ratingBagus, k.popularitas.ratingBuruk])
    expect(g.ulasan.derajat).toEqual([k.popularitas.ulasanBanyak, k.popularitas.ulasanSedikit])
    const fungsi: Record<string, [(x: number) => number, (x: number) => number]> = {
      harga: [(x) => muHarga(x, pref.hargaMin, pref.hargaMaks).baik, (x) => muHarga(x, pref.hargaMin, pref.hargaMaks).buruk],
      jarak: [(x) => muJarak(x, hasil.jarakMaksEfektifKm).baik, (x) => muJarak(x, hasil.jarakMaksEfektifKm).buruk],
      jam: [(x) => muJam(x).baik, (x) => muJam(x).buruk], rating: [ratingBagus, ratingBuruk], ulasan: [ulasanBanyak, ulasanSedikit],
    }
    for (const x of l.grafik) {
      for (const [i, kv] of x.kurva.entries()) {
        for (const p of kv.titik) expect(p.y).toBe(fungsi[x.id][i](p.x))
        expect(kv.titik.length).toBeGreaterThan(40)
      }
      // titik tekuk ikut tergambar, jadi interpolasi di antara titik tidak menyimpang dari engine
      expect(x.penandaX).toBeGreaterThanOrEqual(x.domain[0])
      expect(x.penandaX).toBeLessThanOrEqual(x.domain[1])
      if (!x.terpotong) {
        expect(fungsi[x.id][0](x.nilai)).toBe(x.derajat[0])
        expect(fungsi[x.id][1](x.nilai)).toBe(x.derajat[1])
      }
    }
    expect(l.popularitas).toEqual({ baik: k.popularitas.baik, buruk: k.popularitas.buruk })
  })
  it('tempat 24 jam: nilai jam terpotong di tepi grafik, tetap benar', () => {
    const p = [buatTempat({ id: 2, buka24Jam: true })]
    const h = jalankanPipeline(p, pref)
    const l = langkahFuzzy(h.peringkat[0], pref, h.jarakMaksEfektifKm)
    const jam = l.grafik.find((x) => x.id === 'jam')!
    expect(jam.nilai).toBe(1440)
    expect(jam.terpotong).toBe(true)
    expect(jam.penandaX).toBe(180)
    expect(jam.derajat).toEqual([1, 0])
  })
  it('jarak 0 untuk semua kandidat tidak menghasilkan domain nol', () => {
    const h = jalankanPipeline([buatTempat({ id: 2 })], buatPref({ jarakMaksKm: 0 }))
    const j = langkahFuzzy(h.peringkat[0], buatPref({ jarakMaksKm: 0 }), h.jarakMaksEfektifKm).grafik.find((x) => x.id === 'jarak')!
    expect(j.domain[1]).toBeGreaterThan(j.domain[0])
  })
})

describe('tabel', () => {
  const rows = hasil.peringkat
  it('pencarian nama dan alamat, tak peka kapital', () => {
    expect(saringHasil(rows, '').length).toBe(rows.length)
    expect(saringHasil(rows, 'kaliurang').every((r) => r.place.alamat === 'Jl. Kaliurang')).toBe(true)
    expect(saringHasil(rows, '  TEMPAT a0 ').map((r) => r.place.nama)).toEqual(['Tempat A0'])
    expect(saringHasil(rows, 'zzz')).toHaveLength(0)
  })
  it('urut per kolom naik/turun, stabil dengan peringkat sebagai penentu seri', () => {
    const skorNaik = urutkanTabel(rows, { kolom: 'skor', arah: 'naik' })
    for (let i = 1; i < skorNaik.length; i++) expect(skorNaik[i].rincian.skor).toBeGreaterThanOrEqual(skorNaik[i - 1].rincian.skor)
    const jarakTurun = urutkanTabel(rows, { kolom: 'jarak', arah: 'turun' })
    for (let i = 1; i < jarakTurun.length; i++) expect(jarakTurun[i].jarakKm).toBeLessThanOrEqual(jarakTurun[i - 1].jarakKm)
    const nama = urutkanTabel(rows, { kolom: 'nama', arah: 'naik' }).map((r) => r.place.nama)
    expect(nama).toEqual([...nama].sort((a, b) => a.localeCompare(b, 'id')))
    const pr = urutkanTabel(rows, { kolom: 'peringkat', arah: 'naik' })
    expect(pr.map((r) => r.peringkat)).toEqual(rows.map((r) => r.peringkat))
    expect(rows[0].peringkat).toBe(1) // masukan tidak diubah
  })
  it('paginasi: > 100 baris dipotong 50; <= 100 satu halaman; halaman dijepit', () => {
    expect(ukuranHalaman(100)).toBe(100)
    expect(ukuranHalaman(101)).toBe(50)
    expect(ukuranHalaman(0)).toBe(1)
    const x = Array.from({ length: 120 }, (_, i) => i)
    const h3 = ambilHalaman(x, 3, 50)
    expect(h3.item).toHaveLength(20)
    expect([h3.dari, h3.sampai, h3.jumlahHalaman]).toEqual([101, 120, 3])
    expect(ambilHalaman(x, 99, 50).hal).toBe(3)
    expect(ambilHalaman(x, -4, 50).hal).toBe(1)
    expect(ambilHalaman([], 1, 1)).toEqual({ item: [], hal: 1, jumlahHalaman: 1, dari: 0, sampai: 0 })
  })
})

describe('peringkat & analisis', () => {
  it('distribusi: total = jumlah skor, skor 100 masuk bin terakhir, 0 bin pertama', () => {
    const d = distribusiSkor([0, 9.99, 10, 55, 99.9, 100, 100])
    expect(d.reduce((s, b) => s + b.jumlah, 0)).toBe(7)
    expect([d[0].jumlah, d[1].jumlah, d[5].jumlah, d[9].jumlah]).toEqual([2, 1, 1, 3])
  })
  it('statSkor: median genap/ganjil, kosong -> null', () => {
    expect(statSkor([])).toBeNull()
    expect(statSkor([30, 10, 20])).toEqual({ maks: 30, min: 10, median: 20, rata: 20 })
    expect(statSkor([10, 20, 30, 50])!.median).toBe(25)
  })
  it('kontribusi: poin = bobot x derajat BAIK engine', () => {
    const t = hasil.peringkat[0]
    for (const c of kontribusiKriteria(t.rincian, pref.bobot)) {
      expect(c.poin).toBe(pref.bobot[c.v] * t.rincian.keanggotaan[c.v].baik)
      expect(c.poin).toBeLessThanOrEqual(c.bobot)
    }
  })
  it('bobot sama -> tak ada perubahan peringkat; bobot lain -> perubahan konsisten (naik = awal - baru)', () => {
    const sama = bandingkanPeringkat(hasil.peringkat, peringkatDenganBobot(places, pref, pref.bobot))
    expect([...sama.values()].every((p) => p.selisih === 0)).toBe(true)
    const lain = peringkatDenganBobot(places, pref, { harga: 10, jarak: 10, jam: 10, popularitas: 70 })
    const b = bandingkanPeringkat(hasil.peringkat, lain)
    expect(b.size).toBe(hasil.peringkat.length)
    for (const p of b.values()) expect(p.selisih).toBe(p.awal - p.baru)
    expect([...b.values()].some((p) => p.selisih !== 0)).toBe(true)
    expect([...b.values()].reduce((s, p) => s + p.selisih, 0)).toBe(0)
  })
  it('variasi bobot: total 100, min 10, tanpa duplikat, tanpa bobot awal', () => {
    for (const b of [pref.bobot, { harga: 10, jarak: 10, jam: 10, popularitas: 70 }, { harga: 25, jarak: 25, jam: 25, popularitas: 25 }]) {
      const v = variasiBobot(b)
      expect(v.length).toBeGreaterThan(0)
      expect(new Set(v.map((x) => JSON.stringify(x.bobot))).size).toBe(v.length)
      for (const { bobot } of v) {
        expect(bobot.harga + bobot.jarak + bobot.jam + bobot.popularitas).toBe(100)
        expect(Math.min(bobot.harga, bobot.jarak, bobot.jam, bobot.popularitas)).toBeGreaterThanOrEqual(10)
        expect(JSON.stringify(bobot)).not.toBe(JSON.stringify(b))
      }
    }
  })
  it('cekStabil: kebanyakan 1 tempat unggul telak = stabil; hasil konsisten dengan skenario', () => {
    const unggul = [
      buatTempat({ id: 2, nama: 'Juara', hargaMin: 10000, hargaMax: 10000, rating: 5, jumlahUlasan: 2000 }),
      ...dataAcak(5, 3).map((p) => ({ ...p, hargaMin: 90000, hargaMax: 95000, rating: 2.8, jumlahUlasan: 5, lat: geser(6) })),
    ].map((p, i) => ({ ...p, id: i + 2 }))
    const h = jalankanPipeline(unggul, buatPref({ hargaMaks: 100000, jarakMaksKm: 0 }))
    const s = cekStabil(unggul, buatPref({ hargaMaks: 100000, jarakMaksKm: 0 }), h.peringkat)
    expect(s.teratas[0]).toBe(2)
    expect(s.stabil).toBe(s.skenario.every((x) => x.sama))
    const s2 = cekStabil(places, pref, hasil.peringkat)
    expect(s2.stabil).toBe(s2.skenario.every((x) => x.sama))
    expect(s2.skenario.length).toBeGreaterThan(0)
  })
  it('cekStabil: tidak stabil bila urutan 3 teratas berubah pada variasi', () => {
    // dua tempat dengan trade-off harga vs popularitas: variasi bobot membalik urutan
    const a = buatTempat({ id: 2, nama: 'Murah', hargaMin: 10000, hargaMax: 10000, rating: 3.6, jumlahUlasan: 120 })
    const b = buatTempat({ id: 3, nama: 'Populer', hargaMin: 60000, hargaMax: 60000, rating: 4.9, jumlahUlasan: 900 })
    const c = buatTempat({ id: 4, nama: 'Tengah', hargaMin: 35000, hargaMax: 35000, rating: 4.2, jumlahUlasan: 400 })
    const ps = [a, b, c]
    let ditemukan = false
    for (const bobot of [{ harga: 35, jarak: 30, jam: 20, popularitas: 15 }, { harga: 25, jarak: 25, jam: 25, popularitas: 25 }, { harga: 20, jarak: 10, jam: 10, popularitas: 60 }, { harga: 60, jarak: 10, jam: 10, popularitas: 20 }]) {
      const p = buatPref({ hargaMaks: 100000, jarakMaksKm: 0, bobot })
      const s = cekStabil(ps, p, jalankanPipeline(ps, p).peringkat)
      expect(s.stabil).toBe(s.skenario.every((x) => x.sama))
      if (!s.stabil) ditemukan = true
    }
    expect(ditemukan).toBe(true)
  })
})

describe('tampilan', () => {
  it('formatKm / labelSisa', () => {
    expect(formatKm(0.45)).toBe('450 m')
    expect(formatKm(1.25)).toBe('1,3 km')
    expect(formatKm(NaN)).toBe('–')
    expect(labelSisa(90)).toBe('1 jam 30 mnt')
    expect(labelSisa(120)).toBe('2 jam')
    expect(labelSisa(45)).toBe('45 mnt')
    expect(labelSisa(1440)).toBe('tanpa batas')
  })
  it('linkAman hanya http/https', () => {
    expect(linkAman('https://maps.google.com/?q=1')).toBe('https://maps.google.com/?q=1')
    expect(linkAman('javascript:alert(1)')).toBeNull()
    expect(linkAman('data:text/html,x')).toBeNull()
    expect(linkAman('bukan url')).toBeNull()
    expect(linkAman('')).toBeNull()
  })
  it('jadwal & status jam, termasuk lewat tengah malam dan 24 jam', () => {
    const malam = buatTempat({ id: 2, jam: Array(7).fill({ buka: 18 * 60, tutup: 2 * 60 }) })
    expect(jadwalHari(malam, 2)).toBe('18:00–02:00')
    expect(jadwalHari(buatTempat({ jam: Array(7).fill(null) }), 2)).toBe('Tutup')
    expect(jadwalHari(buatTempat({ buka24Jam: true }), 2)).toBe('Buka 24 jam')
    const p = buatPref({ jamKunjungan: 19 * 60, jamPulang: 21 * 60 })
    const h = jalankanPipeline([malam], p).peringkat[0]
    expect(statusJam(h, p)).toEqual({ teks: 'Buka sampai 02:00', tone: 'ok' })
    const h24 = jalankanPipeline([buatTempat({ id: 3, buka24Jam: true })], p).peringkat[0]
    expect(statusJam(h24, p).teks).toBe('Buka 24 jam')
  })
  it('alasan singkat: menyebut kriteria unggul dan kurang sesuai derajat BAIK', () => {
    const p = buatPref({ hargaMaks: 100000, jarakMaksKm: 10 })
    const bagus = jalankanPipeline([buatTempat({ id: 2, hargaMin: 10000, hargaMax: 10000, rating: 4.8, jumlahUlasan: 800 })], p).peringkat[0]
    expect(alasanSingkat(bagus, p.bobot)).toMatch(/^Unggul di harga terjangkau dan jarak dekat/)
    const jelek = jalankanPipeline([buatTempat({ id: 2, hargaMin: 90000, hargaMax: 100000, rating: 3, jumlahUlasan: 10, lat: geser(9), jam: Array(7).fill({ buka: 8 * 60, tutup: 21 * 60 + 30 }) })], p).peringkat[0]
    const a = alasanSingkat(jelek, p.bobot)
    expect(a).toMatch(/^Tidak ada kriteria yang menonjol; kurang di /)
    expect(a.endsWith('.')).toBe(true)
  })
  it('perbandingan 3 teratas: terbaik per baris, tanpa sorotan bila semua sama', () => {
    const top = hasil.peringkat.slice(0, 3)
    const b = bandingkanTeratas(top, pref)
    expect(b.map((x) => x.kunci)).toEqual(['skor', 'harga', 'jarak', 'rating', 'ulasan', 'sisa', 'status'])
    expect(b[0].terbaik).toEqual([0]) // peringkat 1 = skor tertinggi
    expect(b.every((x) => x.nilai.length === 3)).toBe(true)
    const sama = bandingkanTeratas([top[0], top[0], top[0]], pref)
    expect(sama.every((x) => x.terbaik.length === 0)).toBe(true)
    expect(bandingkanTeratas([], pref)).toEqual([])
    expect(bandingkanTeratas(top.slice(0, 1), pref)[0].terbaik).toEqual([])
  })
  it('snapSheet: titik terdekat dan dorongan kecepatan', () => {
    const t = [120, 360, 640]
    expect(snapSheet(130, t)).toBe(120)
    expect(snapSheet(300, t)).toBe(360)
    expect(snapSheet(300, t, 1)).toBe(360)
    expect(snapSheet(250, t, 1)).toBe(360)
    expect(snapSheet(250, t, -1)).toBe(120)
    expect(snapSheet(9999, t)).toBe(640)
  })
})
