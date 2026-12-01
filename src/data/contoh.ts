import { NAMA_HARI } from '@/engine/types'
import type { BarisSheet } from './template'

/** PRNG deterministik (mulberry32) agar berkas contoh selalu sama. */
function acak(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const NAMA = [
  'Kopi Teduh', 'Warung Embun', 'Kedai Langit Sore', 'Dapur Pelita', 'Rumah Teh Kenanga', 'Angkringan Bulan Sabit',
  'Soto Bukit Kecil', 'Gudeg Pojok Asri', 'Bakmi Lentera', 'Roti Pagi Tanjung', 'Sate Lembah Hijau', 'Kafe Batu Biru',
  'Es Dawet Pelataran', 'Nasi Liwet Cempaka', 'Warung Kopi Sudut', 'Kedai Ombak Darat', 'Dapur Rimba', 'Martabak Purnama',
  'Wedang Ronde Selasar', 'Burger Gang Mawar', 'Ramen Kabut', 'Kopi Jalan Pelan', 'Warung Tenda Biru', 'Pecel Sinar Pagi',
  'Mie Ayam Tikungan', 'Teras Kopi Aksara', 'Rumah Makan Padi Emas', 'Bubur Fajar', 'Roti Bakar Nusa', 'Gelato Tepi Sawah',
  'Sambal Kita', 'Bakso Seribu Rasa', 'Kopi Tengah Malam', 'Warung Begadang', 'Nasi Kucing Lorong', 'Kafe Pasar Mini',
  'Dimsum Lantai Dua', 'Kedai Senja Kuning', 'Es Teler Beranda', 'Lesehan Rembulan',
]
const KECAMATAN = ['Gejayan', 'Kotabaru', 'Prawirotaman', 'Condongcatur', 'Godean', 'Kalasan', 'Jetis', 'Depok']

type Jam = [string, string] | null
const seragam = (b: string, t: string): Jam[] => NAMA_HARI.map(() => [b, t])

/** Pola jam: variasi buka biasa, pagi, lewat tengah malam, tutup "00:00", hari libur, dan 24 jam. */
function polaJam(i: number): { h24: boolean; jam: Jam[] } {
  switch (i % 8) {
    case 0: return { h24: false, jam: seragam('10:00', '22:00') }
    case 1: return { h24: false, jam: seragam('06:00', '14:00') }
    case 2: return { h24: false, jam: seragam('18:00', '02:00') } // lewat tengah malam
    case 3: return { h24: false, jam: seragam('09:00', '00:00') } // tutup "00:00"
    case 4: return { h24: false, jam: seragam('11:00', '21:00').map((j, d) => (d === 0 ? null : j)) } // Senin libur
    case 5: return { h24: true, jam: seragam('-', '-') as Jam[] } // 24 jam
    case 6: return { h24: false, jam: seragam('16:00', '01:00').map((j, d) => (d >= 4 ? ['16:00', '03:00'] : j)) as Jam[] } // akhir pekan lebih larut
    default: return { h24: false, jam: seragam('08:00', '17:00').map((j, d) => (d === 6 ? null : j)) } // Minggu libur
  }
}

/** 40 tempat FIKTIF di sekitar Yogyakarta untuk berkas contoh. */
export function barisContoh(): BarisSheet[] {
  const rnd = acak(20260601)
  return NAMA.map((nama, i) => {
    const { h24, jam } = polaJam(i)
    const hargaMin = Math.round((8000 + rnd() * 90000) / 1000) * 1000
    const hargaMax = Math.round((hargaMin * (1.4 + rnd() * 2.2)) / 1000) * 1000
    let rating = Math.round((3.2 + rnd() * 1.7) * 10) / 10
    let ulasan = Math.round(Math.exp(Math.log(8) + rnd() * (Math.log(2500) - Math.log(8))))
    if (i === 3) { rating = 4.9; ulasan = 12 } // rating tinggi, ulasan sedikit
    if (i === 9) { rating = 3.4; ulasan = 1800 } // ulasan banyak, rating rendah
    if (i === 11) { rating = 5; ulasan = 2400 }
    const lat = Math.round((-7.7956 + (rnd() - 0.5) * 0.12) * 1e6) / 1e6
    const lng = Math.round((110.3695 + (rnd() - 0.5) * 0.14) * 1e6) / 1e6
    const bisa = i % 13 === 7 ? 'Tidak' : 'Ya' // beberapa hanya bawa pulang
    return [
      nama, hargaMin, Math.max(hargaMax, hargaMin), rating, ulasan, lat, lng, bisa, h24 ? 'Ya' : 'Tidak',
      ...jam.flatMap((j) => (j ? [j[0], j[1]] : ['-', '-'])),
      `Jl. Contoh No. ${i + 1}, ${KECAMATAN[i % KECAMATAN.length]}, Yogyakarta (data fiktif)`,
      `https://www.google.com/maps?q=${lat},${lng}`,
    ]
  })
}
