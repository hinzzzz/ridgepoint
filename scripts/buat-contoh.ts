// Membuat public/contoh-data.xlsx (±40 tempat fiktif sekitar Yogyakarta).
// Jalankan: npm run buat:contoh
import tulis from 'write-excel-file/node'
import { barisContoh } from '../src/data/contoh'
import { lembarData, lembarPetunjuk } from '../src/data/template'

const baris = barisContoh()
await tulis([lembarData(baris), lembarPetunjuk()] as never).toFile('public/contoh-data.xlsx')
console.log(`public/contoh-data.xlsx: ${baris.length} tempat`)
