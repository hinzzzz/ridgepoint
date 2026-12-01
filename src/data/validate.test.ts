import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { KOLOM_TEMPLATE, KOLOM_WAJIB } from './columns'
import { barisContoh, KANDIDAT_CONTOH } from './contoh'
import { bacaXlsx } from './parseXlsx'
import { BARIS_CONTOH_TEMPLATE, lembarData, lembarPetunjuk, lembarTemplate } from './template'
import { validasiTabel, type Sel } from './validate'

const keBlob = (b: Uint8Array | ArrayBuffer): Blob =>
  new Blob([b instanceof Uint8Array ? Uint8Array.from(b) : b])

const header = [...KOLOM_WAJIB]

function baris(o: Record<string, Sel> = {}): Sel[] {
  const dasar: Record<string, Sel> = {
    kode: 'A1',
    nama: 'Rizky Pratama',
    ipk: 3.82,
    nilai_tes_teknis: 88,
    nilai_microteaching: 80,
    beban_sks: 18,
  }
  const semua: Record<string, Sel> = { ...dasar, ...o }
  return header.map((k) => semua[k])
}

describe('validasiTabel', () => {
  it('baris valid dibaca penuh dengan kuota bawaan 1', () => {
    const r = validasiTabel([header, baris()])
    expect(r.fatal).toBeNull()
    expect(r.kuotaLolos).toBe(1)
    expect(r.sumberKuota).toBe('bawaan')
    expect(r.kandidat).toHaveLength(1)
    expect(r.kandidat[0]).toEqual({
      id: 2,
      kode: 'A1',
      nama: 'Rizky Pratama',
      ipk: 3.82,
      nilaiTesTeknis: 88,
      nilaiMicroteaching: 80,
      bebanSks: 18,
    })
  })

  it('angka format Indonesia (3,82) dan en-US (3.82), urutan kolom bebas, header tak peka kapital', () => {
    const h = [...header, 'kuota_lolos'].map((k) => k.toUpperCase()).reverse()
    const b1 = [2, 18, '80,5', '88.5', '3,82', 'Rizky Pratama', 'A1']
    const b2 = ['', 20, '90', '79,25', '3.68', 'Dewi Lestari', 'A2']
    const r = validasiTabel([h, b1, b2])
    expect(r.fatal).toBeNull()
    expect(r.galat).toEqual([])
    expect(r.kuotaLolos).toBe(2)
    expect(r.sumberKuota).toBe('berkas')
    expect(r.kandidat[0]).toMatchObject({ kode: 'A1', ipk: 3.82, nilaiTesTeknis: 88.5, nilaiMicroteaching: 80.5, bebanSks: 18 })
    expect(r.kandidat[1]).toMatchObject({ kode: 'A2', ipk: 3.68, nilaiTesTeknis: 79.25, nilaiMicroteaching: 90, bebanSks: 20 })
  })

  it('baris bermasalah dilewati dengan nomor baris, kolom, alasan (rentang, kode ganda, format); baris valid dipakai', () => {
    const r = validasiTabel([
      header,
      baris({ kode: 'A1', nama: 'Kandidat Valid 1' }),
      baris({ kode: 'a1', nama: 'Kode Ganda' }),
      baris({ kode: 'A2', nama: 'IPK Kelebihan', ipk: 4.2 }),
      baris({ kode: 'A3', nama: 'Tes Negatif', nilai_tes_teknis: -5 }),
      baris({ kode: 'A4', nama: 'Micro Kelebihan', nilai_microteaching: 101 }),
      baris({ kode: 'A5', nama: 'SKS Pecahan', beban_sks: 18.5 }),
      baris({ kode: '', nama: '', ipk: 'abc', beban_sks: -1 }),
      baris({ kode: 'A6', nama: 'Kandidat Valid 2', ipk: '3,45', nilai_tes_teknis: 92, nilai_microteaching: 72, beban_sks: 16 }),
    ])
    expect(r.fatal).toBeNull()
    expect(r.kandidat.map((k) => k.kode)).toEqual(['A1', 'A6'])
    expect(r.totalBaris).toBe(8)
    expect(r.barisBermasalah).toBe(6)

    const kolomDiBaris = (n: number) => r.galat.filter((g) => g.baris === n).map((g) => g.kolom)
    expect(kolomDiBaris(3)).toEqual(['kode'])
    expect(kolomDiBaris(4)).toEqual(['ipk'])
    expect(kolomDiBaris(5)).toEqual(['nilai_tes_teknis'])
    expect(kolomDiBaris(6)).toEqual(['nilai_microteaching'])
    expect(kolomDiBaris(7)).toEqual(['beban_sks'])
    expect(kolomDiBaris(8)).toEqual(expect.arrayContaining(['kode', 'nama', 'ipk', 'beban_sks']))
    for (const g of r.galat) expect(g.alasan.length).toBeGreaterThan(5)
  })

  it('baris kosong di tabel datar dilewati tanpa dihitung', () => {
    const r = validasiTabel([header, baris({ kode: 'A1' }), Array(header.length).fill(null), baris({ kode: 'A2', nama: 'Dewi' })])
    expect(r.totalBaris).toBe(2)
    expect(r.kandidat.map((k) => k.id)).toEqual([2, 4])
  })

  it('galat tingkat berkas menyebut sheet, kolom dicari, dan sheet tersedia', () => {
    expect(validasiTabel([]).fatal).toMatch(/kosong/i)
    const hilang = validasiTabel([header.filter((k) => k !== 'ipk' && k !== 'beban_sks'), []], {
      namaSheet: 'Ringkasan',
      daftarSheet: ['Ringkasan', 'Lainnya'],
    })
    expect(hilang.fatal).toMatch(/ipk/)
    expect(hilang.fatal).toMatch(/beban_sks/)
    expect(hilang.fatal).toMatch(/Ringkasan/)
    expect(hilang.fatal).toMatch(/Lainnya/)
    expect(validasiTabel([header]).fatal).toMatch(/Tidak ada baris data/)
    const semuaBuruk = validasiTabel([header, baris({ ipk: 9 })])
    expect(semuaBuruk.fatal).toMatch(/Tidak ada baris kandidat yang valid/)
    expect(semuaBuruk.galat).toHaveLength(1)
  })
})

describe('berkas .xlsx nyata (tulis -> baca & SPK_FINAL.xlsx)', () => {
  it('membaca SPK_FINAL.xlsx menjadi 5 kandidat + kuota 1 tanpa pesan "Kolom wajib tidak ditemukan"', async () => {
    const fixture = path.resolve(import.meta.dirname, '__fixtures__/SPK_FINAL.xlsx')
    const r = await bacaXlsx(keBlob(fs.readFileSync(fixture)))
    expect(r.fatal).toBeNull()
    expect(r.fatal ?? '').not.toMatch(/Kolom wajib tidak ditemukan/i)
    expect(r.formatSumber).toBe('workbook')
    expect(r.namaSheet).toBe('DATA KANDIDAT')
    expect(r.kuotaLolos).toBe(1)
    expect(r.sumberKuota).toBe('berkas')
    expect(r.kandidat).toHaveLength(5)
    expect(r.galat).toEqual([])
    expect(r.kandidat.map((k) => ({
      kode: k.kode,
      nama: k.nama,
      ipk: k.ipk,
      nilaiTesTeknis: k.nilaiTesTeknis,
      nilaiMicroteaching: k.nilaiMicroteaching,
      bebanSks: k.bebanSks,
    }))).toEqual([...KANDIDAT_CONTOH])
  })

  it('tidak memperlakukan sheet pertama sebagai data bila sheet data_kandidat (spasi/garis bawah/huruf acak) ada', async () => {
    const { default: tulis } = await import('write-excel-file/node')
    const buf = await tulis([
      { sheet: 'DESKRIPSI', data: [['Judul', 'Bukan data kandidat'], ['Keterangan', 'Sheet pertama']] },
      {
        sheet: ' data_kandidat ',
        data: [
          ['Judul Bebas'],
          ['', 'Kode Alternatif', 'Nama Kandidat', 'IPK', 'Nilai Tes Teknis (0-100)', 'Nilai Microteaching (0-100)', 'Jumlah Beban SKS'],
          ['', 'A1', 'Rizky Pratama', 3.82, 88, 80, 18],
          ['', '', '', '', '', '', ''],
          ['', 'Tabel 2 - Skor 1-5'],
          ['', 'Kode Alternatif', 'Nama Kandidat', 'C1', 'C2', 'C3', 'C4'],
          ['', 'A1', 'Rizky Pratama', 5, 5, 4, 4],
          ['', 'Kuota Lolos', null, 2],
        ],
      },
    ] as never).toBuffer()

    const r = await bacaXlsx(keBlob(buf))
    expect(r.fatal).toBeNull()
    expect(r.formatSumber).toBe('workbook')
    expect(r.kandidat).toHaveLength(1)
    expect(r.kandidat[0]).toMatchObject({ kode: 'A1', nama: 'Rizky Pratama', ipk: 3.82, bebanSks: 18 })
    expect(r.kuotaLolos).toBe(2)
  })

  it('menyebut sheet yang dicari, kolom dicari, dan sheet tersedia bila sheet/kolom tidak cocok', async () => {
    const { default: tulis } = await import('write-excel-file/node')
    const buf = await tulis([
      { sheet: 'Info', data: [['Catatan', 'Nilai'], ['X', 1]] },
      { sheet: 'Rekap', data: [['A', 'B']] },
    ] as never).toBuffer()

    const r = await bacaXlsx(keBlob(buf))
    expect(r.fatal).not.toBeNull()
    expect(r.fatal).toMatch(/Info/)
    expect(r.fatal).toMatch(/DATA KANDIDAT/)
    expect(r.fatal).toMatch(/kode/)
    expect(r.fatal).toMatch(/Info, Rekap/)
  })

  it('berkas contoh public/contoh-data.xlsx: 5 kandidat valid, kuota 1, sama dengan generator', async () => {
    const b = await bacaXlsx(keBlob(fs.readFileSync('public/contoh-data.xlsx')))
    expect(b.fatal).toBeNull()
    expect(b.kandidat).toHaveLength(5)
    expect(b.kuotaLolos).toBe(1)
    expect(b.galat).toEqual([])

    const { default: tulis } = await import('write-excel-file/node')
    const buf = await tulis([lembarData(barisContoh()), lembarPetunjuk()] as never).toBuffer()
    const a = await bacaXlsx(keBlob(buf))
    expect(a.kandidat).toEqual(b.kandidat)
  })

  it('template yang diunduh bisa dibaca kembali: kolom benar, 5 contoh valid, lembar Petunjuk ada', async () => {
    const { default: tulis } = await import('write-excel-file/node')
    const buf = await tulis(lembarTemplate() as never).toBuffer()
    const r = await bacaXlsx(keBlob(buf))
    expect(r.fatal).toBeNull()
    expect(r.kandidat).toHaveLength(BARIS_CONTOH_TEMPLATE.length)
    expect(r.kuotaLolos).toBe(1)
    expect(r.galat).toEqual([])

    const { readSheet } = await import('read-excel-file/universal')
    const petunjuk = (await readSheet(keBlob(buf), 'Petunjuk')) as unknown[][]
    expect(petunjuk.length).toBeGreaterThan(5)
    const head = (await readSheet(keBlob(buf), 'Data')) as string[][]
    expect(head[0]).toEqual([...KOLOM_TEMPLATE])
  })

  it('berkas bukan xlsx -> galat fatal yang jelas, tidak melempar', async () => {
    const r = await bacaXlsx(new Blob(['bukan excel']))
    expect(r.fatal).toMatch(/tidak bisa dibaca/i)
    expect(r.kandidat).toEqual([])
  })
})
