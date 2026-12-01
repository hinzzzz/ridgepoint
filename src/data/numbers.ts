/**
 * Normalisasi angka format Indonesia (titik = ribuan, koma = desimal) dan en-US (koma = ribuan,
 * titik = desimal). Pemisah tunggal yang ambigu (mis. "25,000" vs "-7,756") ditentukan oleh jenis kolom:
 * - 'bulat'   (harga, ulasan): pemisah tunggal + tepat 3 digit sesudahnya = ribuan; selain itu desimal.
 * - 'desimal' (rating, koordinat): pemisah tunggal selalu desimal.
 * Bila titik dan koma sama-sama ada, pemisah yang paling kanan adalah desimal.
 */
export type JenisAngka = 'bulat' | 'desimal'

const GRUP_RIBUAN = /^\d{1,3}(?:SEP\d{3})+$/

function ribuanValid(bagian: string, sep: '.' | ','): boolean {
  const re = new RegExp(GRUP_RIBUAN.source.replaceAll('SEP', sep === '.' ? '\\.' : ','))
  return re.test(bagian)
}

export function parseAngka(masukan: unknown, jenis: JenisAngka): number | null {
  if (typeof masukan === 'number') return Number.isFinite(masukan) ? masukan : null
  if (typeof masukan !== 'string') return null
  let s = masukan.replace(/[\s\u00a0\u202f]/g, '').replace(/^rp\.?/i, '')
  let tanda = 1
  if (s.startsWith('-')) { tanda = -1; s = s.slice(1) } else if (s.startsWith('+')) s = s.slice(1)
  if (!/^[\d.,]*\d$/.test(s) || !/\d/.test(s)) return null

  const titik = s.split('.').length - 1
  const koma = s.split(',').length - 1
  let angka: string

  if (titik > 0 && koma > 0) {
    const desimal: '.' | ',' = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ','
    const ribu = desimal === '.' ? ',' : '.'
    if ((desimal === '.' ? titik : koma) !== 1) return null
    const [depan, belakang] = s.split(desimal)
    if (!ribuanValid(depan, ribu)) return null
    angka = depan.split(ribu).join('') + '.' + belakang
  } else if (titik + koma === 0) {
    angka = s
  } else {
    const sep: '.' | ',' = titik > 0 ? '.' : ','
    const jumlah = titik + koma
    if (jumlah > 1) {
      if (jenis === 'desimal' || !ribuanValid(s, sep)) return null
      angka = s.split(sep).join('')
    } else {
      const [depan, belakang] = s.split(sep)
      const ribuan = jenis === 'bulat' && belakang.length === 3 && depan.length >= 1 && depan.length <= 3 && depan !== '0'
      angka = ribuan ? depan + belakang : `${depan || '0'}.${belakang}`
    }
  }
  const n = Number(angka)
  return Number.isFinite(n) ? tanda * n : null
}

/** "Ya"/"Tidak" (juga y/t, yes/no, true/false, 1/0, boolean). null bila tidak dikenali. */
export function parseYaTidak(masukan: unknown): boolean | null {
  if (typeof masukan === 'boolean') return masukan
  if (typeof masukan === 'number') return masukan === 1 ? true : masukan === 0 ? false : null
  if (typeof masukan !== 'string') return null
  const s = masukan.trim().toLowerCase()
  if (['ya', 'y', 'yes', 'true', '1'].includes(s)) return true
  if (['tidak', 't', 'no', 'n', 'false', '0'].includes(s)) return false
  return null
}
