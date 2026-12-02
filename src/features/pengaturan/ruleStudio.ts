import type { Kandidat } from '@/data/types'
import {
  KODE_KRITERIA,
  buatRuleMamdaniDefault,
  hitungKeanggotaan,
  salinModelMamdani,
  type KondisiRule,
  type ModelMamdani,
  type OperatorRule,
  type RuleMamdani,
} from '@/engine'
import type { KodeKriteria } from '@/lib/kriteria'

export interface DrafRule {
  operator: OperatorRule
  kondisi: KondisiRule[]
  outputId: string
  aktif: boolean
}

export interface HasilValidasiRule {
  valid: boolean
  galat: string | null
  bentrokKode?: string
}

export interface HasilCakupanRule {
  total: number
  tercakup: number
  belumTercakup: number
}

export interface ItemPratinjauAktivasi {
  kandidat: Kandidat
  alpha: number
}

export interface HasilPratinjauAktivasi {
  jumlahTotal: number
  jumlahAktif: number
  teratas: ItemPratinjauAktivasi[]
}

const NILAI_KRITERIA_KANDIDAT: Record<KodeKriteria, (k: Kandidat) => number> = {
  C1: (k) => k.ipk,
  C2: (k) => k.nilaiTesTeknis,
  C3: (k) => k.nilaiMicroteaching,
  C4: (k) => k.bebanSks,
}

/** Kunci kanonik (operator + kondisi terurut) untuk mendeteksi rule dengan logika identik. */
export function kunciKondisiRule(operator: OperatorRule, kondisi: readonly KondisiRule[]): string {
  const terurut = [...kondisi]
    .sort((a, b) => a.kriteria.localeCompare(b.kriteria))
    .map((k) => `${k.kriteria}=${k.himpunanId}`)
    .join('&')
  return `${operator}|${terurut}`
}

/** Memvalidasi form rule (minimal 1 kondisi, unik per kriteria, output valid, dan tidak bentrok). */
export function validasiDrafRule(
  draf: DrafRule,
  model: ModelMamdani,
  editRuleId?: string | null,
): HasilValidasiRule {
  if (draf.operator !== 'AND' && draf.operator !== 'OR') {
    return { valid: false, galat: 'Operator rule harus AND atau OR.' }
  }
  if (!Array.isArray(draf.kondisi) || draf.kondisi.length === 0) {
    return { valid: false, galat: 'Minimal 1 kondisi kriteria harus dipilih.' }
  }

  const petaInput = new Map(model.input.map((kr) => [kr.kode, kr]))
  const kriteriaTerpakai = new Set<KodeKriteria>()

  for (const knd of draf.kondisi) {
    if (kriteriaTerpakai.has(knd.kriteria)) {
      return {
        valid: false,
        galat: `Kriteria ${knd.kriteria} maksimal hanya boleh dipilih satu kali per rule.`,
      }
    }
    kriteriaTerpakai.add(knd.kriteria)

    const kr = petaInput.get(knd.kriteria)
    if (!kr || !kr.himpunan.some((h) => h.id === knd.himpunanId)) {
      return {
        valid: false,
        galat: `Himpunan untuk kriteria ${knd.kriteria} tidak valid.`,
      }
    }
  }

  if (!model.output.himpunan.some((h) => h.id === draf.outputId)) {
    return { valid: false, galat: 'Himpunan output yang dipilih tidak valid.' }
  }

  const kunciBaru = kunciKondisiRule(draf.operator, draf.kondisi)
  const bentrok = model.rule.find(
    (r) => r.id !== editRuleId && kunciKondisiRule(r.operator, r.kondisi) === kunciBaru,
  )
  if (bentrok) {
    return {
      valid: false,
      galat: `Rule dengan operator dan kondisi yang sama sudah ada pada ${bentrok.kode}.`,
      bentrokKode: bentrok.kode,
    }
  }

  return { valid: true, galat: null }
}

/** Menghasilkan kode unik berikutnya seperti R82, R83, ... */
export function buatKodeRuleBerikutnya(rules: readonly RuleMamdani[]): string {
  const terpakai = new Set(rules.map((r) => r.kode.toUpperCase()))
  let maks = rules.length
  for (const r of rules) {
    const m = /^R(\d+)$/i.exec(r.kode.trim())
    if (m) maks = Math.max(maks, Number(m[1]))
  }
  let nomor = maks + 1
  while (terpakai.has(`R${nomor}`)) nomor++
  return `R${nomor}`
}

/** Membuat model baru dengan tambahan satu rule di akhir daftar. */
export function tambahRuleKeModel(model: ModelMamdani, draf: DrafRule): ModelMamdani {
  const next = salinModelMamdani(model)
  const kode = buatKodeRuleBerikutnya(next.rule)
  next.rule.push({
    id: `${kode}_${Date.now()}`,
    kode,
    operator: draf.operator,
    kondisi: draf.kondisi.map((k) => ({ ...k })),
    outputId: draf.outputId,
    aktif: draf.aktif,
  })
  return next
}

/** Memperbarui rule yang sudah ada berdasarkan id. */
export function perbaruiRuleDiModel(model: ModelMamdani, ruleId: string, draf: DrafRule): ModelMamdani {
  const next = salinModelMamdani(model)
  const idx = next.rule.findIndex((r) => r.id === ruleId)
  if (idx < 0) return next
  next.rule[idx] = {
    ...next.rule[idx],
    operator: draf.operator,
    kondisi: draf.kondisi.map((k) => ({ ...k })),
    outputId: draf.outputId,
    aktif: draf.aktif,
  }
  return next
}

/** Menduplikat rule tanpa pengecekan bentrok operator+kondisi; disisipkan tepat setelah rule sumber. */
export function duplikatRuleDiModel(model: ModelMamdani, ruleId: string): ModelMamdani {
  const next = salinModelMamdani(model)
  const idx = next.rule.findIndex((r) => r.id === ruleId)
  if (idx < 0) return next
  const sumber = next.rule[idx]
  const kode = buatKodeRuleBerikutnya(next.rule)
  const salinan: RuleMamdani = {
    id: `${kode}_${Date.now()}`,
    kode,
    operator: sumber.operator,
    kondisi: sumber.kondisi.map((k) => ({ ...k })),
    outputId: sumber.outputId,
    aktif: sumber.aktif,
  }
  next.rule.splice(idx + 1, 0, salinan)
  return next
}

/** Menghapus rule berdasarkan id. */
export function hapusRuleDariModel(model: ModelMamdani, ruleId: string): ModelMamdani {
  const next = salinModelMamdani(model)
  next.rule = next.rule.filter((r) => r.id !== ruleId)
  return next
}

/** Mengubah status aktif/nonaktif rule berdasarkan id. */
export function toggleAktifRuleDiModel(model: ModelMamdani, ruleId: string): ModelMamdani {
  const next = salinModelMamdani(model)
  const target = next.rule.find((r) => r.id === ruleId)
  if (target) target.aktif = !target.aktif
  return next
}

/** Mengembalikan 81 rule bawaan tanpa mengubah parameter himpunan input/output yang tersimpan. */
export function pulihkanRuleBawaanDiModel(model: ModelMamdani): ModelMamdani {
  const next = salinModelMamdani(model)
  next.rule = buatRuleMamdaniDefault()
  return next
}

function ruleCocokKombinasi(r: RuleMamdani, komb: Record<KodeKriteria, string>): boolean {
  if (!r.aktif || r.kondisi.length === 0) return false
  if (r.operator === 'AND') {
    return r.kondisi.every((k) => komb[k.kriteria] === k.himpunanId)
  }
  return r.kondisi.some((k) => komb[k.kriteria] === k.himpunanId)
}

/** Menghitung cakupan kombinasi (3x3x3x3 = 81) terhadap daftar rule aktif pada model. */
export function hitungCakupanRule(model: ModelMamdani): HasilCakupanRule {
  const perKode = new Map(model.input.map((kr) => [kr.kode, kr.himpunan]))
  const h1List = perKode.get('C1') ?? []
  const h2List = perKode.get('C2') ?? []
  const h3List = perKode.get('C3') ?? []
  const h4List = perKode.get('C4') ?? []

  const aturanAktif = model.rule.filter((r) => r.aktif && r.kondisi.length > 0)
  let total = 0
  let tercakup = 0

  for (const h1 of h1List) {
    for (const h2 of h2List) {
      for (const h3 of h3List) {
        for (const h4 of h4List) {
          total++
          const komb: Record<KodeKriteria, string> = {
            C1: h1.id,
            C2: h2.id,
            C3: h3.id,
            C4: h4.id,
          }
          if (aturanAktif.some((r) => ruleCocokKombinasi(r, komb))) {
            tercakup++
          }
        }
      }
    }
  }

  return { total, tercakup, belumTercakup: total - tercakup }
}

/** Menghitung berapa kandidat yang mengaktifkan draf rule (α > 0) beserta 5 teratas. */
export function hitungPratinjauAktivasiRule(
  kandidat: readonly Kandidat[],
  model: ModelMamdani,
  operator: OperatorRule,
  kondisi: readonly KondisiRule[],
): HasilPratinjauAktivasi {
  if (kandidat.length === 0) {
    return { jumlahTotal: 0, jumlahAktif: 0, teratas: [] }
  }
  if (kondisi.length === 0) {
    return { jumlahTotal: kandidat.length, jumlahAktif: 0, teratas: [] }
  }

  const petaKriteria = new Map(model.input.map((kr) => [kr.kode, kr]))
  const aktif: ItemPratinjauAktivasi[] = []

  for (const k of kandidat) {
    let alpha = operator === 'AND' ? 1 : 0
    for (const knd of kondisi) {
      const kr = petaKriteria.get(knd.kriteria)
      const h = kr?.himpunan.find((item) => item.id === knd.himpunanId)
      if (!kr || !h) {
        alpha = operator === 'AND' ? 0 : alpha
        continue
      }
      const mentah = NILAI_KRITERIA_KANDIDAT[knd.kriteria](k)
      const terjepit = Number.isFinite(mentah) ? Math.min(kr.maks, Math.max(kr.min, mentah)) : kr.min
      const mu = Number.isFinite(mentah) ? hitungKeanggotaan(h, terjepit) : 0
      alpha = operator === 'AND' ? Math.min(alpha, mu) : Math.max(alpha, mu)
    }
    if (alpha > 0) {
      aktif.push({ kandidat: k, alpha })
    }
  }

  aktif.sort(
    (a, b) =>
      b.alpha - a.alpha ||
      a.kandidat.kode.localeCompare(b.kandidat.kode, 'id') ||
      a.kandidat.id - b.kandidat.id,
  )

  return {
    jumlahTotal: kandidat.length,
    jumlahAktif: aktif.length,
    teratas: aktif.slice(0, 5),
  }
}

export function toneOutputId(outputId: string): 'ok' | 'warn' | 'bad' | 'neutral' {
  if (outputId === 'tidak_layak') return 'bad'
  if (outputId === 'dipertimbangkan') return 'warn'
  if (outputId === 'layak' || outputId === 'sangat_layak') return 'ok'
  return 'neutral'
}

/** Membentuk kalimat teks rule, mis. "IF IPK = Tinggi AND Tes Teknis = Sedang THEN Kelayakan = Layak". */
export function formatTeksRule(
  rule: Pick<RuleMamdani, 'operator' | 'kondisi' | 'outputId'>,
  model: ModelMamdani,
): {
  antecedent: string
  consequent: string
  outputLabel: string
} {
  const petaKriteria = new Map(model.input.map((kr) => [kr.kode, kr]))
  const urutan = [...rule.kondisi].sort(
    (a, b) => KODE_KRITERIA.indexOf(a.kriteria) - KODE_KRITERIA.indexOf(b.kriteria),
  )
  const bagian = urutan.map((knd) => {
    const kr = petaKriteria.get(knd.kriteria)
    const namaKr = kr?.nama ?? knd.kriteria
    const labelH = kr?.himpunan.find((h) => h.id === knd.himpunanId)?.label ?? knd.himpunanId
    return `${namaKr} = ${labelH}`
  })
  const outH = model.output.himpunan.find((h) => h.id === rule.outputId)
  const outputLabel = outH?.label ?? rule.outputId
  const namaOut = model.output.nama ?? 'Kelayakan'
  return {
    antecedent: `IF ${bagian.join(` ${rule.operator} `)}`,
    consequent: `THEN ${namaOut} = ${outputLabel}`,
    outputLabel,
  }
}
