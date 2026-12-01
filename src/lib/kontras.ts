// Perhitungan kontras WCAG 2.x untuk token warna di src/styles/index.css. TypeScript murni (tanpa DOM).

export type Tema = 'terang' | 'gelap'
export type Peta = Record<string, string>

export interface BlokCss { selector: string; media: string | null; body: string }

/** Mengurai CSS datar + @media (rekursif) menjadi daftar blok, tanpa komentar. Aturan @ lain (@theme, @keyframes) dilewati. */
export function uraiBlok(css: string): BlokCss[] {
  const hasil: BlokCss[] = []
  const proses = (teks: string, media: string | null) => {
    let awal = 0
    for (;;) {
      const buka = teks.indexOf('{', awal)
      if (buka === -1) return
      let dalam = 1
      let j = buka + 1
      while (j < teks.length && dalam > 0) {
        if (teks[j] === '{') dalam++
        else if (teks[j] === '}') dalam--
        j++
      }
      const sebelum = teks.slice(awal, buka)
      const selector = sebelum.slice(sebelum.lastIndexOf(';') + 1).trim().replace(/\s+/g, ' ')
      const isi = teks.slice(buka + 1, j - 1)
      if (selector.startsWith('@media')) proses(isi, selector.replace(/^@media\s*/, ''))
      else if (!selector.startsWith('@')) hasil.push({ selector, media, body: isi })
      awal = j
    }
  }
  proses(css.replace(/\/\*[\s\S]*?\*\//g, ''), null)
  return hasil
}

export function uraiDeklarasi(body: string): Peta {
  const out: Peta = {}
  for (const m of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);?/gi)) out[m[1]] = m[2].trim()
  return out
}

const SEL_GELAP_MANUAL = ":root[data-theme='dark']"
const SEL_GELAP_OTOMATIS = ":root:not([data-theme='light'])"

export interface TokenTema { terang: Peta; gelap: Peta; gelapOtomatis: Peta }

export function bacaToken(css: string): TokenTema {
  const blok = uraiBlok(css)
  const terang: Peta = {}
  let gelap: Peta = {}
  let gelapOtomatis: Peta = {}
  for (const b of blok) {
    if (b.selector === ':root' && b.media === null) Object.assign(terang, uraiDeklarasi(b.body))
    else if (b.selector === SEL_GELAP_MANUAL && b.media === null) gelap = { ...gelap, ...uraiDeklarasi(b.body) }
    else if (b.selector === SEL_GELAP_OTOMATIS && b.media?.includes('prefers-color-scheme: dark')) gelapOtomatis = { ...gelapOtomatis, ...uraiDeklarasi(b.body) }
  }
  return { terang, gelap, gelapOtomatis }
}

/** Nilai token akhir pada satu tema (gelap menimpa terang), var(--x) diselesaikan sampai hex. */
export function selesaikan(token: TokenTema, tema: Tema): Peta {
  const dasar: Peta = tema === 'terang' ? { ...token.terang } : { ...token.terang, ...token.gelap }
  const keluar: Peta = {}
  const ambil = (nama: string, tingkat = 0): string => {
    const v = dasar[nama]
    if (v === undefined) throw new Error(`Token ${nama} tidak ada`)
    const m = v.match(/^var\((--[a-z0-9-]+)\)$/i)
    if (m) {
      if (tingkat > 10) throw new Error(`Rujukan melingkar di ${nama}`)
      return ambil(m[1], tingkat + 1)
    }
    return v
  }
  for (const k of Object.keys(dasar)) keluar[k] = ambil(k)
  return keluar
}

export function hexKeRgb(hex: string): [number, number, number] {
  const h = hex.trim().replace(/^#/, '')
  const p = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  if (!/^[0-9a-f]{6}$/i.test(p)) throw new Error(`Bukan warna hex 6 digit: ${hex}`)
  return [0, 2, 4].map((i) => parseInt(p.slice(i, i + 2), 16)) as [number, number, number]
}

export function luminans(hex: string): number {
  const [r, g, b] = hexKeRgb(hex).map((c) => {
    const x = c / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function rasioKontras(a: string, b: string): number {
  const la = luminans(a)
  const lb = luminans(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

export type Jenis = 'teks' | 'teks-besar' | 'non-teks'
export const AMBANG: Record<Jenis, number> = { teks: 4.5, 'teks-besar': 3, 'non-teks': 3 }

export interface Pasangan { nama: string; depan: string; belakang: string; jenis: Jenis }

/** Pasangan warna yang benar-benar dipakai di UI (teks, ikon, batas kontrol, seri grafik). */
export const PASANGAN: Pasangan[] = [
  { nama: 'Teks isi di latar halaman', depan: '--fg', belakang: '--bg', jenis: 'teks' },
  { nama: 'Teks isi di kartu', depan: '--fg', belakang: '--surface', jenis: 'teks' },
  { nama: 'Teks sekunder di latar halaman', depan: '--muted', belakang: '--bg', jenis: 'teks' },
  { nama: 'Teks sekunder di kartu', depan: '--muted', belakang: '--surface', jenis: 'teks' },
  { nama: 'Teks brand aksen di latar halaman', depan: '--sky-700', belakang: '--bg', jenis: 'teks' },
  { nama: 'Tombol utama (teks)', depan: '--on-primary', belakang: '--primary', jenis: 'teks' },
  { nama: 'Status OK (teks) di kartu', depan: '--ok', belakang: '--surface', jenis: 'teks' },
  { nama: 'Status peringatan (teks) di kartu', depan: '--warn', belakang: '--surface', jenis: 'teks' },
  { nama: 'Status galat (teks) di kartu', depan: '--bad', belakang: '--surface', jenis: 'teks' },
  { nama: 'Status galat (teks) di latar halaman', depan: '--bad', belakang: '--bg', jenis: 'teks' },
  { nama: 'Teks angka batang grafik (di atas seri C1 IPK)', depan: '--surface', belakang: '--sky-700', jenis: 'teks' },
  { nama: 'Teks angka batang grafik (di atas seri C2 Tes Teknis)', depan: '--surface', belakang: '--slate', jenis: 'teks' },
  { nama: 'Teks angka batang grafik (di atas seri C3 Microteaching)', depan: '--surface', belakang: '--ok', jenis: 'teks' },
  { nama: 'Teks angka batang grafik (di atas seri C4 Beban SKS)', depan: '--surface', belakang: '--warn', jenis: 'teks' },
  { nama: 'Cincin fokus di latar halaman', depan: '--accent', belakang: '--bg', jenis: 'non-teks' },
  { nama: 'Cincin fokus di kartu', depan: '--accent', belakang: '--surface', jenis: 'non-teks' },
  { nama: 'Batas kolom isian/pilihan di kartu', depan: '--control-line', belakang: '--surface', jenis: 'non-teks' },
  { nama: 'Batas kolom isian/pilihan di latar halaman', depan: '--control-line', belakang: '--bg', jenis: 'non-teks' },
  { nama: 'Seri grafik C1 IPK di kartu', depan: '--sky-700', belakang: '--surface', jenis: 'non-teks' },
  { nama: 'Seri grafik C2 Tes Teknis di kartu', depan: '--slate', belakang: '--surface', jenis: 'non-teks' },
  { nama: 'Seri grafik C3 Microteaching di kartu', depan: '--ok', belakang: '--surface', jenis: 'non-teks' },
  { nama: 'Seri grafik C4 Beban SKS di kartu', depan: '--warn', belakang: '--surface', jenis: 'non-teks' },
  { nama: 'Ikon aksen (unggah) di kartu', depan: '--accent', belakang: '--surface', jenis: 'non-teks' },
  { nama: 'Segmen batang bobot C3 di kartu', depan: '--sky', belakang: '--surface', jenis: 'non-teks' },
  { nama: 'Segmen batang bobot C4 di kartu', depan: '--slate-300', belakang: '--surface', jenis: 'non-teks' },
]

export interface HasilKontras extends Pasangan { tema: Tema; rasio: number; ambang: number; lolos: boolean }

export function hitungKontras(css: string): HasilKontras[] {
  const token = bacaToken(css)
  const out: HasilKontras[] = []
  for (const tema of ['terang', 'gelap'] as const) {
    const t = selesaikan(token, tema)
    for (const p of PASANGAN) {
      const rasio = rasioKontras(t[p.depan], t[p.belakang])
      const ambang = AMBANG[p.jenis]
      out.push({ ...p, tema, rasio, ambang, lolos: rasio >= ambang })
    }
  }
  return out
}

/** Blok gelap manual dan otomatis harus berisi token yang sama persis. Mengembalikan daftar selisih. */
export function selisihBlokGelap(css: string): string[] {
  const { gelap, gelapOtomatis } = bacaToken(css)
  const kunci = new Set([...Object.keys(gelap), ...Object.keys(gelapOtomatis)])
  const beda: string[] = []
  for (const k of kunci) if (gelap[k] !== gelapOtomatis[k]) beda.push(`${k}: manual=${gelap[k] ?? '(tidak ada)'} otomatis=${gelapOtomatis[k] ?? '(tidak ada)'}`)
  return beda
}

export function tabelMarkdown(hasil: HasilKontras[]): string {
  const baris = ['| Tema | Pasangan | Rasio | Min | Hasil |', '|---|---|---:|---:|---|']
  for (const h of hasil) baris.push(`| ${h.tema} | ${h.nama} (${h.depan} / ${h.belakang}) | ${h.rasio.toFixed(2)} | ${h.ambang} | ${h.lolos ? 'lolos' : '**GAGAL**'} |`)
  return baris.join('\n')
}
