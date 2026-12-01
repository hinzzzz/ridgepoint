import { lembarTemplate } from './template'

/** Membuat template .xlsx di peramban lalu mengunduhnya. Pustaka dimuat malas. */
export async function unduhTemplate(): Promise<void> {
  const { default: tulis } = await import('write-excel-file/browser')
  await tulis(lembarTemplate() as never).toFile('template-spk-asisten-lab.xlsx')
}

/** Mengambil berkas contoh dari folder public sebagai File. */
export async function ambilContoh(): Promise<File> {
  const res = await fetch(`${import.meta.env.BASE_URL}contoh-data.xlsx`)
  if (!res.ok) throw new Error('Berkas contoh tidak ditemukan.')
  return new File([await res.blob()], 'contoh-data.xlsx')
}
