// Tema terang/gelap: 'sistem' mengikuti prefers-color-scheme (CSS), 'terang'/'gelap' adalah pilihan manual yang disimpan.
export type PilihanTema = 'sistem' | 'terang' | 'gelap'
export const KUNCI_TEMA = 'spk-asisten-lab:tema'
export const URUTAN_TEMA: readonly PilihanTema[] = ['sistem', 'terang', 'gelap']

type Penyimpanan = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const valid = (x: unknown): x is PilihanTema => x === 'sistem' || x === 'terang' || x === 'gelap'
export const berikutnya = (p: PilihanTema): PilihanTema => URUTAN_TEMA[(URUTAN_TEMA.indexOf(p) + 1) % URUTAN_TEMA.length]

export function bacaTema(st?: Penyimpanan): PilihanTema {
  try {
    const v = (st ?? localStorage).getItem(KUNCI_TEMA)
    return valid(v) ? v : 'sistem'
  } catch {
    return 'sistem'
  }
}

/** Mengembalikan false bila penyimpanan diblokir (mode privat, kuota); tema tetap berlaku untuk sesi ini. */
export function simpanTema(p: PilihanTema, st?: Penyimpanan): boolean {
  try {
    const s = st ?? localStorage
    if (p === 'sistem') s.removeItem(KUNCI_TEMA)
    else s.setItem(KUNCI_TEMA, p)
    return true
  } catch {
    return false
  }
}

/** Nilai atribut data-theme untuk pilihan ini; null = biarkan CSS mengikuti sistem. */
export const atributTema = (p: PilihanTema): 'light' | 'dark' | null => (p === 'terang' ? 'light' : p === 'gelap' ? 'dark' : null)

const WARNA_META = { light: '#f1f1f0', dark: '#091d36' } as const

export function terapkanTema(p: PilihanTema, root: HTMLElement = document.documentElement): void {
  const a = atributTema(p)
  if (a) root.setAttribute('data-theme', a)
  else root.removeAttribute('data-theme')
  // theme-color: pilihan manual mengganti kedua meta berbasis media; sistem mengembalikannya.
  for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const asli = m.dataset.asli ?? (m.dataset.asli = m.content)
    m.content = a ? WARNA_META[a] : asli
  }
}
