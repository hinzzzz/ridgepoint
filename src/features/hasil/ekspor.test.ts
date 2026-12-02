import { describe, expect, it } from 'vitest'
import { buatPengaturanAwal, type HasilTersimpan } from '@/data/hasil'
import { bacaXlsx } from '@/data/parseXlsx'
import { muatBlobSpkFinal } from '@/data/spkFinalFixture'
import { jalankanSpk } from '@/engine'
import { BOBOT_TETAP } from '@/lib/kriteria'
import { keCsv, namaBerkas, netralkanRumus, susunEkspor } from './ekspor'
import { lembarXlsx } from './eksporFile'

const keBlob = (b: Uint8Array | ArrayBuffer): Blob =>
  new Blob([b instanceof Uint8Array ? Uint8Array.from(b) : b])

describe('ekspor & alur unggah SPK_FINAL.xlsx', () => {
  it('alur penuh SPK_FINAL.xlsx -> jalankanSpk -> ekspor CSV & 8 sheet Excel (Data, Bobot, SAW, WP, AHP, TOPSIS, Fuzzy, Rekap)', async () => {
    const laporan = await bacaXlsx(await muatBlobSpkFinal())
    expect(laporan.fatal).toBeNull()
    expect(laporan.kandidat).toHaveLength(5)
    expect(laporan.kuotaLolos).toBe(1)

    const hasil = jalankanSpk(laporan.kandidat, { kuotaLolos: laporan.kuotaLolos })
    expect(hasil.konsensus[0].kandidat.kode).toBe('A1')
    expect(hasil.konsensus[0].kandidat.nama).toBe('Rizky Pratama')
    expect(hasil.konsensus[0].peringkat).toBe(1)
    expect(hasil.konsensus[0].status).toBe('Diterima')

    const tersimpan: HasilTersimpan = {
      pengaturan: buatPengaturanAwal(laporan.kuotaLolos),
      bobotAktif: { ...BOBOT_TETAP },
      hasil,
      dibuatPada: Date.UTC(2026, 11, 1, 3, 0, 0),
    }

    const paket = susunEkspor(tersimpan)
    expect(paket.sheets.map((s) => s.nama)).toEqual([
      'Data',
      'Bobot',
      'SAW',
      'WP',
      'AHP',
      'TOPSIS',
      'Fuzzy',
      'Rekap',
    ])

    const rekap = paket.sheets.find((s) => s.nama === 'Rekap')!
    expect(rekap.baris).toHaveLength(5)
    expect(rekap.baris[0][1]).toBe('A1')
    expect(rekap.baris[0][16]).toBe('Diterima')

    // Sheet Fuzzy memuat 5 baris ringkasan lama + himpunan, rule aktif, dan rincian per kandidat Mamdani
    const fuzzy = paket.sheets.find((s) => s.nama === 'Fuzzy')!
    expect(fuzzy.baris[0][0]).toBe('A1')
    expect(fuzzy.baris[0][8]).toBe(89.74)
    expect(fuzzy.baris[0][9]).toBe(1)
    const teksFuzzy = fuzzy.baris.map((r) => r.join('|')).join('\n')
    expect(teksFuzzy).toContain('Model Fuzzy Mamdani – Himpunan & Parameter')
    expect(teksFuzzy).toContain('Model Fuzzy Mamdani – Daftar Rule Aktif')
    expect(teksFuzzy).toContain('Rincian Mamdani per Kandidat')
    expect(teksFuzzy).toContain('Sangat Layak')

    // Tulis dan baca ulang workbook 8 sheet
    const { default: tulis } = await import('write-excel-file/node')
    const { default: bacaSemua } = await import('read-excel-file/universal')
    const buf = await tulis(lembarXlsx(paket) as never).toBuffer()
    const terbaca = await bacaSemua(keBlob(buf))
    expect(terbaca.map((s) => s.sheet)).toEqual([
      'Data',
      'Bobot',
      'SAW',
      'WP',
      'AHP',
      'TOPSIS',
      'Fuzzy',
      'Rekap',
    ])

    // CSV: BOM, CRLF, memuat hasil Rekap dan ringkasan model Mamdani
    const csv = keCsv(paket)
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(csv).toContain('Peringkat Konsensus,Kode,Nama Kandidat')
    expect(csv).toContain('1,A1,Rizky Pratama')
    expect(csv).toContain('Diterima')
    expect(csv).toContain('# Ringkasan Model & Rincian Fuzzy Mamdani')
    expect(csv).toContain('Sangat Layak')
  })

  it('netralkanRumus menetralkan awalan berbahaya dan namaBerkas memakai format baru', () => {
    expect(netralkanRumus('=1+1')).toBe("'=1+1")
    expect(netralkanRumus('-5')).toBe("'-5")
    expect(netralkanRumus('Rizky')).toBe('Rizky')
    expect(namaBerkas('xlsx', new Date(2026, 11, 1, 9, 5).getTime())).toBe('spk-asisten-lab-hasil-20261201-0905.xlsx')
  })
})
