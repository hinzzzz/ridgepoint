// Menghitung kontras token warna terhadap WCAG AA. Pakai: npm run kontras [-- --md]
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { hitungKontras, selisihBlokGelap, tabelMarkdown } from '../src/lib/kontras'

const css = readFileSync(path.resolve(import.meta.dirname, '../src/styles/index.css'), 'utf8')
const hasil = hitungKontras(css)
const beda = selisihBlokGelap(css)

if (process.argv.includes('--md')) console.log(tabelMarkdown(hasil))
else {
  for (const h of hasil) console.log(`${h.lolos ? 'OK  ' : 'GAGAL'} [${h.tema.padEnd(6)}] ${h.rasio.toFixed(2).padStart(5)} (min ${h.ambang}) ${h.nama}`)
}
const gagal = hasil.filter((h) => !h.lolos)
console.log(`\n${hasil.length - gagal.length}/${hasil.length} pasangan lolos AA; blok gelap manual vs otomatis: ${beda.length === 0 ? 'identik' : 'BEDA'}`)
for (const b of beda) console.log(`  ${b}`)
process.exit(gagal.length > 0 || beda.length > 0 ? 1 : 0)
