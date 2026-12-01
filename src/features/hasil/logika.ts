// Logika murni halaman Hasil (tanpa React/DOM). Semua angka berasal dari objek rincian engine;
// modul ini hanya menyusun tampilan, tidak menghitung ulang skor.
import { jalankanPipeline, type TempatBerperingkat } from '@/engine/pipeline'
import { cekBuka, formatJam } from '@/engine/time'
import { muHarga, muJam, muJarak, ratingBagus, ratingBuruk, ulasanBanyak, ulasanSedikit } from '@/engine/membership'
import type { RincianAturan, RincianSkor } from '@/engine/tsukamoto'
import { NAMA_HARI, VARIABEL, type Bobot, type Hari, type Place, type Preferensi, type Variabel } from '@/engine/types'
import { formatRp } from '../preferensi/harga'
import { LABEL_VARIABEL, ubahBobot } from '../preferensi/bobot'

/* ---------- format ---------- */
export const formatSkor = (s: number): string => s.toFixed(1).replace('.', ',')
export const formatAngka = (n: number, digit = 3): string => n.toFixed(digit).replace('.', ',')
export function formatKm(km: number): string {
  if (!Number.isFinite(km)) return '–'
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1).replace('.', ',')} km`
}
export function labelSisa(menit: number): string {
  if (menit >= 1440) return 'tanpa batas'
  const j = Math.floor(menit / 60)
  const m = Math.round(menit % 60)
  return j === 0 ? `${m} mnt` : m === 0 ? `${j} jam` : `${j} jam ${m} mnt`
}
export const hargaTengah = (p: Place): number => (p.hargaMin + p.hargaMax) / 2
export const teksHarga = (p: Place): string => (p.hargaMin === p.hargaMax ? formatRp(p.hargaMin) : `${formatRp(p.hargaMin)}–${formatRp(p.hargaMax)}`)

/** Hanya http/https yang boleh jadi tautan (data berasal dari berkas pengguna). */
export function linkAman(url: string): string | null {
  try {
    const u = new URL(url.trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null
  } catch {
    return null
  }
}

export function jadwalHari(p: Place, hari: Hari): string {
  if (p.buka24Jam) return 'Buka 24 jam'
  const j = p.jam[hari]
  return j ? `${formatJam(j.buka)}–${formatJam(j.tutup)}` : 'Tutup'
}

export interface StatusJam { teks: string; tone: 'ok' | 'warn' | 'neutral' }
export function statusJam(t: TempatBerperingkat, pref: Preferensi): StatusJam {
  const tone = t.sisaMenit >= 120 ? 'ok' : t.sisaMenit < 60 ? 'warn' : 'neutral'
  if (t.place.buka24Jam) return { teks: 'Buka 24 jam', tone: 'ok' }
  const s = cekBuka(t.place, pref.hari, pref.jamKunjungan)
  return { teks: s.tutupMenit === null ? 'Buka' : `Buka sampai ${formatJam(s.tutupMenit)}`, tone }
}

export function ringkasanPref(pref: Preferensi): { waktu: string; harga: string; jarak: string } {
  return {
    waktu: `${NAMA_HARI[pref.hari]}, ${formatJam(pref.jamKunjungan)}–${formatJam(pref.jamPulang)}`,
    harga: `${formatRp(pref.hargaMin)}–${formatRp(pref.hargaMaks)}`,
    jarak: pref.jarakMaksKm > 0 ? `≤ ${formatKm(pref.jarakMaksKm)}` : 'semua jarak',
  }
}

/* ---------- alasan singkat otomatis ---------- */
const FRASA_UNGGUL: Record<Variabel, (t: TempatBerperingkat) => string> = {
  harga: () => 'harga terjangkau',
  jarak: (t) => `jarak dekat (${formatKm(t.jarakKm)})`,
  jam: () => 'waktu buka cukup lama',
  popularitas: (t) => `populer (${t.place.rating.toFixed(1).replace('.', ',')}★, ${t.place.jumlahUlasan} ulasan)`,
}
const FRASA_KURANG: Record<Variabel, string> = { harga: 'harga relatif mahal', jarak: 'agak jauh', jam: 'jam buka terbatas', popularitas: 'popularitas rendah' }

/** Dibuat dari derajat BAIK tiap kriteria x bobot. Ambang: >= 0,6 unggul, < 0,3 kurang. */
export function alasanSingkat(t: TempatBerperingkat, bobot: Bobot): string {
  const nilai = VARIABEL.map((v, i) => ({ v, i, baik: t.rincian.keanggotaan[v].baik }))
  const unggul = nilai.filter((n) => n.baik >= 0.6).sort((a, b) => bobot[b.v] * b.baik - bobot[a.v] * a.baik || a.i - b.i).slice(0, 2)
  const kurang = nilai.filter((n) => n.baik < 0.3).sort((a, b) => bobot[b.v] * (1 - b.baik) - bobot[a.v] * (1 - a.baik) || a.i - b.i).slice(0, 1)
  const depan = unggul.length > 0 ? `Unggul di ${unggul.map((n) => FRASA_UNGGUL[n.v](t)).join(' dan ')}` : 'Tidak ada kriteria yang menonjol'
  return kurang.length > 0 ? `${depan}; kurang di ${FRASA_KURANG[kurang[0].v]}.` : `${depan}.`
}

/* ---------- kontribusi kriteria ---------- */
export interface Kontribusi { v: Variabel; label: string; bobot: number; baik: number; poin: number }
/** Kecocokan per kriteria: poin = bobot x derajat BAIK (0..bobot). Penjelasan kasar; skor sebenarnya dari 16 aturan. */
export function kontribusiKriteria(r: RincianSkor, bobot: Bobot): Kontribusi[] {
  return VARIABEL.map((v) => ({ v, label: LABEL_VARIABEL[v], bobot: bobot[v], baik: r.keanggotaan[v].baik, poin: bobot[v] * r.keanggotaan[v].baik }))
}

/* ---------- distribusi ---------- */
export interface BinSkor { dari: number; sampai: number; jumlah: number }
export function distribusiSkor(skor: readonly number[], jumlahBin = 10): BinSkor[] {
  const lebar = 100 / jumlahBin
  const bins: BinSkor[] = Array.from({ length: jumlahBin }, (_, i) => ({ dari: i * lebar, sampai: (i + 1) * lebar, jumlah: 0 }))
  for (const s of skor) {
    if (!Number.isFinite(s)) continue
    bins[Math.min(jumlahBin - 1, Math.max(0, Math.floor(s / lebar)))].jumlah++
  }
  return bins
}

export interface StatSkor { maks: number; min: number; median: number; rata: number }
export function statSkor(skor: readonly number[]): StatSkor | null {
  if (skor.length === 0) return null
  const u = [...skor].sort((a, b) => a - b)
  const tengah = Math.floor(u.length / 2)
  return { maks: u[u.length - 1], min: u[0], median: u.length % 2 ? u[tengah] : (u[tengah - 1] + u[tengah]) / 2, rata: u.reduce((s, x) => s + x, 0) / u.length }
}

/* ---------- tabel ---------- */
export type KolomTabel = 'peringkat' | 'nama' | 'skor' | 'harga' | 'jarak' | 'rating' | 'ulasan' | 'sisa'
export interface UrutTabel { kolom: KolomTabel; arah: 'naik' | 'turun' }
export const AMBANG_PAGINASI = 100
export const UKURAN_HALAMAN = 50

export function saringHasil(rows: readonly TempatBerperingkat[], q: string): TempatBerperingkat[] {
  const k = q.trim().toLocaleLowerCase('id')
  if (!k) return [...rows]
  return rows.filter((r) => r.place.nama.toLocaleLowerCase('id').includes(k) || r.place.alamat.toLocaleLowerCase('id').includes(k))
}

const nilaiKolom = (r: TempatBerperingkat, k: Exclude<KolomTabel, 'nama'>): number =>
  k === 'peringkat' ? r.peringkat : k === 'skor' ? r.rincian.skor : k === 'harga' ? hargaTengah(r.place) : k === 'jarak' ? r.jarakKm : k === 'rating' ? r.place.rating : k === 'ulasan' ? r.place.jumlahUlasan : r.sisaMenit

/** Urut stabil; seri diselesaikan dengan peringkat. */
export function urutkanTabel(rows: readonly TempatBerperingkat[], u: UrutTabel): TempatBerperingkat[] {
  const tanda = u.arah === 'naik' ? 1 : -1
  return [...rows].sort((a, b) => {
    const c = u.kolom === 'nama' ? a.place.nama.localeCompare(b.place.nama, 'id') : nilaiKolom(a, u.kolom) - nilaiKolom(b, u.kolom)
    return (c === 0 ? 0 : c * tanda) || a.peringkat - b.peringkat
  })
}

export const ukuranHalaman = (n: number): number => (n > AMBANG_PAGINASI ? UKURAN_HALAMAN : Math.max(n, 1))

export function ambilHalaman<T>(rows: readonly T[], hal: number, ukuran: number): { item: T[]; hal: number; jumlahHalaman: number; dari: number; sampai: number } {
  const jumlahHalaman = Math.max(1, Math.ceil(rows.length / ukuran))
  const h = Math.min(jumlahHalaman, Math.max(1, Math.floor(hal) || 1))
  const awal = (h - 1) * ukuran
  const item = rows.slice(awal, awal + ukuran)
  return { item, hal: h, jumlahHalaman, dari: rows.length === 0 ? 0 : awal + 1, sampai: awal + item.length }
}

/* ---------- perbandingan 3 teratas ---------- */
export interface BarisBanding { kunci: string; label: string; nilai: string[]; terbaik: number[] }
export function bandingkanTeratas(top: readonly TempatBerperingkat[], pref: Preferensi): BarisBanding[] {
  const baris = (kunci: string, label: string, angka: number[], teks: string[], lebihBaik: 'tinggi' | 'rendah'): BarisBanding => {
    const best = lebihBaik === 'tinggi' ? Math.max(...angka) : Math.min(...angka)
    const terbaik = angka.map((a, i) => (a === best ? i : -1)).filter((i) => i >= 0)
    return { kunci, label, nilai: teks, terbaik: terbaik.length === angka.length ? [] : terbaik }
  }
  if (top.length === 0) return []
  return [
    baris('skor', 'Skor', top.map((t) => t.rincian.skor), top.map((t) => formatSkor(t.rincian.skor)), 'tinggi'),
    baris('harga', 'Harga', top.map((t) => hargaTengah(t.place)), top.map((t) => teksHarga(t.place)), 'rendah'),
    baris('jarak', 'Jarak', top.map((t) => t.jarakKm), top.map((t) => formatKm(t.jarakKm)), 'rendah'),
    baris('rating', 'Rating', top.map((t) => t.place.rating), top.map((t) => t.place.rating.toFixed(1).replace('.', ',')), 'tinggi'),
    baris('ulasan', 'Ulasan', top.map((t) => t.place.jumlahUlasan), top.map((t) => String(t.place.jumlahUlasan)), 'tinggi'),
    baris('sisa', 'Sisa waktu setelah pulang', top.map((t) => t.sisaMenit), top.map((t) => labelSisa(t.sisaMenit)), 'tinggi'),
    { kunci: 'status', label: 'Status jam', nilai: top.map((t) => statusJam(t, pref).teks), terbaik: [] },
  ]
}

/* ---------- langkah perhitungan fuzzy ---------- */
export interface Kurva { nama: string; baik: boolean; titik: { x: number; y: number }[] }
export interface GrafikHimpunan {
  id: 'harga' | 'jarak' | 'jam' | 'rating' | 'ulasan'
  judul: string
  satuan: string
  nilai: number
  /** Penanda digambar di x yang dijepit ke domain; terpotong = nilai asli di luar domain. */
  penandaX: number
  terpotong: boolean
  domain: [number, number]
  kurva: [Kurva, Kurva]
  /** Derajat keanggotaan pada nilai (dibaca dari rincian engine). */
  derajat: [number, number]
}
export interface LangkahFuzzy {
  mentah: { kunci: string; label: string; teks: string }[]
  grafik: GrafikHimpunan[]
  /** Objek yang sama dengan rincian.aturan (bukan salinan hitungan). */
  aturan: readonly RincianAturan[]
  popularitas: { baik: number; buruk: number }
  sumAlpha: number
  sumAlphaZ: number
  zStar: number
  skor: number
  netral: boolean
}

/** Titik kurva memanggil fungsi keanggotaan engine; `patah` memastikan titik tekuk ikut tergambar. */
export function sampelKurva(f: (x: number) => number, lo: number, hi: number, patah: readonly number[] = [], n = 48): { x: number; y: number }[] {
  const xs = new Set<number>()
  for (let i = 0; i <= n; i++) xs.add(lo + ((hi - lo) * i) / n)
  for (const p of patah) if (p >= lo && p <= hi) xs.add(p)
  return [...xs].sort((a, b) => a - b).map((x) => ({ x, y: f(x) }))
}

export function langkahFuzzy(t: TempatBerperingkat, pref: Preferensi, jarakMaksEfektifKm: number): LangkahFuzzy {
  const r = t.rincian
  const k = r.keanggotaan
  const buat = (
    id: GrafikHimpunan['id'], judul: string, satuan: string, nilai: number, domain: [number, number], patah: number[],
    fBaik: (x: number) => number, fBuruk: (x: number) => number, namaBaik: string, namaBuruk: string, derajat: [number, number],
  ): GrafikHimpunan => {
    const penandaX = Math.min(domain[1], Math.max(domain[0], nilai))
    return {
      id, judul, satuan, nilai, penandaX, terpotong: penandaX !== nilai, domain, derajat,
      kurva: [
        { nama: namaBaik, baik: true, titik: sampelKurva(fBaik, domain[0], domain[1], patah) },
        { nama: namaBuruk, baik: false, titik: sampelKurva(fBuruk, domain[0], domain[1], patah) },
      ],
    }
  }
  const hv = k.harga.nilai
  const lo = Math.min(pref.hargaMin, hv)
  const hi = Math.max(pref.hargaMaks, hv)
  const pad = hi > lo ? (hi - lo) * 0.1 : 10000
  const jarakHi = Math.max(jarakMaksEfektifKm, k.jarak.nilai) || 1
  const grafik: GrafikHimpunan[] = [
    buat('harga', 'Harga (titik tengah)', 'Rp', hv, [Math.max(0, lo - pad), hi + pad], [pref.hargaMin, pref.hargaMaks],
      (x) => muHarga(x, pref.hargaMin, pref.hargaMaks).baik, (x) => muHarga(x, pref.hargaMin, pref.hargaMaks).buruk, 'MURAH', 'MAHAL', [k.harga.baik, k.harga.buruk]),
    buat('jarak', 'Jarak', 'km', k.jarak.nilai, [0, jarakHi], [0, jarakMaksEfektifKm],
      (x) => muJarak(x, jarakMaksEfektifKm).baik, (x) => muJarak(x, jarakMaksEfektifKm).buruk, 'DEKAT', 'JAUH', [k.jarak.baik, k.jarak.buruk]),
    buat('jam', 'Sisa menit sebelum tutup', 'menit', k.jam.nilai, [0, 180], [60, 120],
      (x) => muJam(x).baik, (x) => muJam(x).buruk, 'CUKUP', 'TERBATAS', [k.jam.baik, k.jam.buruk]),
    buat('rating', 'Rating', '★', k.popularitas.rating, [2.5, 5], [3, 3.5, 4, 4.5],
      ratingBagus, ratingBuruk, 'BAGUS', 'BURUK', [k.popularitas.ratingBagus, k.popularitas.ratingBuruk]),
    buat('ulasan', 'Jumlah ulasan', 'ulasan', k.popularitas.ulasan, [0, 600], [50, 100, 300, 500],
      ulasanBanyak, ulasanSedikit, 'BANYAK', 'SEDIKIT', [k.popularitas.ulasanBanyak, k.popularitas.ulasanSedikit]),
  ]
  return {
    mentah: [
      { kunci: 'harga', label: 'Harga (titik tengah)', teks: formatRp(k.harga.nilai) },
      { kunci: 'jarak', label: 'Jarak', teks: formatKm(k.jarak.nilai) },
      { kunci: 'jam', label: 'Sisa menit sebelum tutup', teks: t.place.buka24Jam ? 'Buka 24 jam (1440 menit)' : `${Math.round(k.jam.nilai)} menit` },
      { kunci: 'rating', label: 'Rating', teks: k.popularitas.rating.toFixed(1).replace('.', ',') },
      { kunci: 'ulasan', label: 'Jumlah ulasan', teks: String(k.popularitas.ulasan) },
    ],
    grafik,
    aturan: r.aturan,
    popularitas: { baik: k.popularitas.baik, buruk: k.popularitas.buruk },
    sumAlpha: r.sumAlpha, sumAlphaZ: r.sumAlphaZ, zStar: r.zStar, skor: r.skor, netral: r.netral,
  }
}

/* ---------- sensitivitas bobot ---------- */
export interface PerubahanPeringkat { id: number; awal: number; baru: number; /** > 0 naik */ selisih: number }

export function peringkatDenganBobot(places: readonly Place[], pref: Preferensi, bobot: Bobot): TempatBerperingkat[] {
  return jalankanPipeline(places, { ...pref, bobot }).peringkat
}

export function bandingkanPeringkat(awal: readonly TempatBerperingkat[], baru: readonly TempatBerperingkat[]): Map<number, PerubahanPeringkat> {
  const peta = new Map<number, number>(awal.map((t) => [t.place.id, t.peringkat]))
  const out = new Map<number, PerubahanPeringkat>()
  for (const t of baru) {
    const a = peta.get(t.place.id)
    if (a !== undefined) out.set(t.place.id, { id: t.place.id, awal: a, baru: t.peringkat, selisih: a - t.peringkat })
  }
  return out
}

/** Variasi wajar: tiap kriteria +/- delta poin (slider saling terkait, aturan sama dengan Preferensi). Duplikat dibuang. */
export function variasiBobot(b: Bobot, delta = 10): { label: string; bobot: Bobot }[] {
  const out: { label: string; bobot: Bobot }[] = []
  const lihat = new Set<string>([JSON.stringify(b)])
  for (const v of VARIABEL) {
    for (const d of [delta, -delta]) {
      const nb = ubahBobot(b, v, b[v] + d)
      const kunci = JSON.stringify(nb)
      if (lihat.has(kunci)) continue
      lihat.add(kunci)
      out.push({ label: `${LABEL_VARIABEL[v]} ${d > 0 ? '+' : '−'}${delta}`, bobot: nb })
    }
  }
  return out
}

export interface HasilStabil { stabil: boolean; teratas: number[]; skenario: { label: string; sama: boolean; teratas: number[] }[] }
/** Stabil bila urutan id 3 teratas sama pada semua variasi bobot wajar. */
export function cekStabil(places: readonly Place[], pref: Preferensi, awal: readonly TempatBerperingkat[], banyak = 3, delta = 10): HasilStabil {
  const ids = (xs: readonly TempatBerperingkat[]) => xs.slice(0, banyak).map((t) => t.place.id)
  const teratas = ids(awal)
  const skenario = variasiBobot(pref.bobot, delta).map(({ label, bobot }) => {
    const t = ids(peringkatDenganBobot(places, pref, bobot))
    return { label, teratas: t, sama: t.length === teratas.length && t.every((x, i) => x === teratas[i]) }
  })
  return { stabil: skenario.every((s) => s.sama), teratas, skenario }
}

/* ---------- bottom sheet ---------- */
/** Titik henti terdekat (px tinggi) dengan dorongan kecepatan (px/ms, positif = naik). */
export function snapSheet(tinggi: number, titik: readonly number[], kecepatan = 0): number {
  const sasaran = tinggi + kecepatan * 200
  return titik.reduce((best, t) => (Math.abs(t - sasaran) < Math.abs(best - sasaran) ? t : best), titik[0])
}
