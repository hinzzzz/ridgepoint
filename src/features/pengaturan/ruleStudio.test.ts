import { describe, expect, it } from 'vitest'
import { MODEL_MAMDANI_DEFAULT, salinModelMamdani } from '@/engine'
import { KANDIDAT_ACUAN } from '@/engine/testutil'
import {
  duplikatRuleDiModel,
  formatTeksRule,
  hapusRuleDariModel,
  hitungCakupanRule,
  hitungPratinjauAktivasiRule,
  perbaruiRuleDiModel,
  pulihkanRuleBawaanDiModel,
  tambahRuleKeModel,
  toggleAktifRuleDiModel,
  validasiDrafRule,
} from './ruleStudio'

describe('Rule Studio – validasi rule & deteksi duplikat', () => {
  it('menolak rule tanpa kondisi, kriteria ganda, dan output tidak valid', () => {
    const tanpaKondisi = validasiDrafRule(
      { operator: 'AND', kondisi: [], outputId: 'layak', aktif: true },
      MODEL_MAMDANI_DEFAULT,
    )
    expect(tanpaKondisi.valid).toBe(false)
    expect(tanpaKondisi.galat).toBeTruthy()

    const kriteriaGanda = validasiDrafRule(
      {
        operator: 'AND',
        kondisi: [
          { kriteria: 'C1', himpunanId: 'tinggi' },
          { kriteria: 'C1', himpunanId: 'sedang' },
        ],
        outputId: 'layak',
        aktif: true,
      },
      MODEL_MAMDANI_DEFAULT,
    )
    expect(kriteriaGanda.valid).toBe(false)
    expect(kriteriaGanda.galat).toContain('C1')

    const outputSalah = validasiDrafRule(
      {
        operator: 'AND',
        kondisi: [{ kriteria: 'C1', himpunanId: 'tinggi' }],
        outputId: 'tidak_terdaftar',
        aktif: true,
      },
      MODEL_MAMDANI_DEFAULT,
    )
    expect(outputSalah.valid).toBe(false)
  })

  it('menolak rule baru/edit dengan operator dan kondisi sama serta menyebut kode rule bentrok', () => {
    const r1 = MODEL_MAMDANI_DEFAULT.rule[0] // R1: AND semua terendah kecuali C4 ringan
    const bentrok = validasiDrafRule(
      {
        operator: r1.operator,
        kondisi: [...r1.kondisi].reverse(), // urutan berbeda tetap dianggap sama
        outputId: 'sangat_layak',
        aktif: true,
      },
      MODEL_MAMDANI_DEFAULT,
    )
    expect(bentrok.valid).toBe(false)
    expect(bentrok.bentrokKode).toBe('R1')
    expect(bentrok.galat).toContain('R1')

    // Saat mengedit R1 sendiri dengan kondisi yang sama, tidak bentrok dengan dirinya sendiri
    const editDiriSendiri = validasiDrafRule(
      {
        operator: r1.operator,
        kondisi: r1.kondisi,
        outputId: 'dipertimbangkan',
        aktif: true,
      },
      MODEL_MAMDANI_DEFAULT,
      r1.id,
    )
    expect(editDiriSendiri.valid).toBe(true)

    // Operator berbeda (OR vs AND) tidak dianggap bentrok
    const bedaOperator = validasiDrafRule(
      {
        operator: 'OR',
        kondisi: r1.kondisi,
        outputId: 'layak',
        aktif: true,
      },
      MODEL_MAMDANI_DEFAULT,
    )
    expect(bedaOperator.valid).toBe(true)
  })
})

describe('Rule Studio – hitung cakupan 3x3x3x3', () => {
  it('81 rule bawaan aktif mencakup seluruh 81 kombinasi (belumTercakup = 0)', () => {
    const cakupan = hitungCakupanRule(MODEL_MAMDANI_DEFAULT)
    expect(cakupan).toEqual({ total: 81, tercakup: 81, belumTercakup: 0 })
  })

  it('menghitung kombinasi yang belum tercakup ketika rule dinonaktifkan atau dihapus', () => {
    let model = toggleAktifRuleDiModel(MODEL_MAMDANI_DEFAULT, MODEL_MAMDANI_DEFAULT.rule[0].id)
    expect(hitungCakupanRule(model)).toEqual({ total: 81, tercakup: 80, belumTercakup: 1 })

    model = hapusRuleDariModel(model, MODEL_MAMDANI_DEFAULT.rule[1].id)
    expect(hitungCakupanRule(model)).toEqual({ total: 81, tercakup: 79, belumTercakup: 2 })

    // Rule parsial (tanpa C4) mencakup 3 kombinasi sekaligus jika kondisi cocok
    const kosong = salinModelMamdani(MODEL_MAMDANI_DEFAULT)
    kosong.rule = []
    expect(hitungCakupanRule(kosong)).toEqual({ total: 81, tercakup: 0, belumTercakup: 81 })

    const parsial = tambahRuleKeModel(kosong, {
      operator: 'AND',
      kondisi: [
        { kriteria: 'C1', himpunanId: 'tinggi' },
        { kriteria: 'C2', himpunanId: 'tinggi' },
        { kriteria: 'C3', himpunanId: 'tinggi' },
      ],
      outputId: 'sangat_layak',
      aktif: true,
    })
    expect(hitungCakupanRule(parsial)).toEqual({ total: 81, tercakup: 3, belumTercakup: 78 })
  })
})

describe('Rule Studio – tambah, edit, duplikat, hapus, pulihkan, dan pratinjau aktivasi', () => {
  it('duplikat menyisipkan salinan tanpa terkena cek bentrok dan hapus membuang rule target', () => {
    const setelahDuplikat = duplikatRuleDiModel(
      MODEL_MAMDANI_DEFAULT,
      MODEL_MAMDANI_DEFAULT.rule[0].id,
    )
    expect(setelahDuplikat.rule).toHaveLength(82)
    expect(setelahDuplikat.rule[1].kode).toBe('R82')
    expect(setelahDuplikat.rule[1].kondisi).toEqual(MODEL_MAMDANI_DEFAULT.rule[0].kondisi)
    expect(setelahDuplikat.rule[1].outputId).toBe(MODEL_MAMDANI_DEFAULT.rule[0].outputId)

    const setelahHapus = hapusRuleDariModel(setelahDuplikat, setelahDuplikat.rule[1].id)
    expect(setelahHapus.rule).toHaveLength(81)
    expect(setelahHapus.rule.some((r) => r.kode === 'R82')).toBe(false)

    const setelahEdit = perbaruiRuleDiModel(setelahHapus, setelahHapus.rule[0].id, {
      operator: 'OR',
      kondisi: [{ kriteria: 'C1', himpunanId: 'tinggi' }],
      outputId: 'layak',
      aktif: true,
    })
    expect(setelahEdit.rule[0].operator).toBe('OR')
    expect(setelahEdit.rule[0].outputId).toBe('layak')

    // Pulihkan 81 rule bawaan tetap menjaga kustomisasi himpunan input/output
    const modelKustomHimpunan = salinModelMamdani(setelahEdit)
    modelKustomHimpunan.input[0].himpunan[0].b = 3.5
    const pulih = pulihkanRuleBawaanDiModel(modelKustomHimpunan)
    expect(pulih.rule).toHaveLength(81)
    expect(pulih.rule[0].operator).toBe('AND')
    expect(pulih.input[0].himpunan[0].b).toBe(3.5)
  })

  it('pratinjau aktivasi menghitung n dari N kandidat + 5 teratas dan aman saat data kandidat kosong', () => {
    const kosong = hitungPratinjauAktivasiRule(
      [],
      MODEL_MAMDANI_DEFAULT,
      'AND',
      [{ kriteria: 'C1', himpunanId: 'tinggi' }],
    )
    expect(kosong).toEqual({ jumlahTotal: 0, jumlahAktif: 0, teratas: [] })

    const aktif = hitungPratinjauAktivasiRule(
      KANDIDAT_ACUAN,
      MODEL_MAMDANI_DEFAULT,
      'AND',
      [{ kriteria: 'C1', himpunanId: 'tinggi' }],
    )
    expect(aktif.jumlahTotal).toBe(5)
    // A1 (3.82->1), A4 (3.91->1), A2 (3.68->0.7), A3 (3.45->0.125); A5 (3.30->0)
    expect(aktif.jumlahAktif).toBe(4)
    expect(aktif.teratas[0].alpha).toBe(1)
    expect(aktif.teratas.map((x) => x.kandidat.kode)).toEqual(['A1', 'A4', 'A2', 'A3'])

    const teks = formatTeksRule(MODEL_MAMDANI_DEFAULT.rule[80], MODEL_MAMDANI_DEFAULT)
    expect(teks.antecedent).toContain('IF IPK = Tinggi')
    expect(teks.consequent).toContain('THEN Kelayakan = Sangat Layak')
  })
})
