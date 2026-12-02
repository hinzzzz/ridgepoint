import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, Copy, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Badge, Button, Checkbox, Dialog, Input, Select } from '@/components/ui'
import { useData } from '@/data/store'
import type { KondisiRule, OperatorRule, RuleMamdani } from '@/engine'
import type { KodeKriteria } from '@/lib/kriteria'
import { S } from '@/lib/strings'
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
  type DrafRule,
} from './ruleStudio'

const T = S.pengaturan.mamdaniModel.ruleStudio
const PER_HALAMAN = 10

function toneOutput(outputId: string): 'ok' | 'warn' | 'bad' | 'neutral' {
  if (outputId === 'tidak_layak') return 'bad'
  if (outputId === 'dipertimbangkan') return 'warn'
  if (outputId === 'layak' || outputId === 'sangat_layak') return 'ok'
  return 'neutral'
}

interface FormState {
  mode: 'tambah' | 'edit'
  ruleId: string | null
  kode: string
  operator: OperatorRule
  pilihan: Record<KodeKriteria, string>
  outputId: string
  aktif: boolean
}

function drafDariForm(form: FormState): DrafRule {
  const kondisi: KondisiRule[] = []
  for (const kode of ['C1', 'C2', 'C3', 'C4'] as const) {
    const hId = form.pilihan[kode]
    if (hId) kondisi.push({ kriteria: kode, himpunanId: hId })
  }
  return {
    operator: form.operator,
    kondisi,
    outputId: form.outputId,
    aktif: form.aktif,
  }
}

export function RuleStudioTab() {
  const { kandidat, modelMamdani, simpanModelMamdaniAktif } = useData()
  const [cari, setCari] = useState('')
  const [filterOutput, setFilterOutput] = useState('')
  const [halaman, setHalaman] = useState(1)
  const [pesanStatus, setPesanStatus] = useState<string | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [hapusTarget, setHapusTarget] = useState<RuleMamdani | null>(null)

  const cakupan = useMemo(() => hitungCakupanRule(modelMamdani), [modelMamdani])

  const ruleDenganTeks = useMemo(
    () =>
      modelMamdani.rule.map((r) => ({
        rule: r,
        teks: formatTeksRule(r, modelMamdani),
      })),
    [modelMamdani],
  )

  const tersaring = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return ruleDenganTeks.filter(({ rule, teks }) => {
      if (filterOutput && rule.outputId !== filterOutput) return false
      if (!q) return true
      const gabung = `${rule.kode} ${teks.antecedent} ${teks.consequent}`.toLowerCase()
      return gabung.includes(q)
    })
  }, [ruleDenganTeks, cari, filterOutput])

  const totalHalaman = Math.max(1, Math.ceil(tersaring.length / PER_HALAMAN))
  const halAktif = Math.min(halaman, totalHalaman)
  const halamanIni = tersaring.slice((halAktif - 1) * PER_HALAMAN, halAktif * PER_HALAMAN)

  const simpanModel = async (nextModel: typeof modelMamdani, pesan: string) => {
    const ok = await simpanModelMamdaniAktif(nextModel)
    setPesanStatus(ok ? pesan : S.pengaturan.mamdaniModel.simpanGagal)
  }

  const bukaTambah = () => {
    setForm({
      mode: 'tambah',
      ruleId: null,
      kode: '',
      operator: 'AND',
      pilihan: { C1: '', C2: '', C3: '', C4: '' },
      outputId: modelMamdani.output.himpunan[0]?.id ?? '',
      aktif: true,
    })
  }

  const bukaEdit = (r: RuleMamdani) => {
    const pilihan: Record<KodeKriteria, string> = { C1: '', C2: '', C3: '', C4: '' }
    for (const knd of r.kondisi) {
      pilihan[knd.kriteria] = knd.himpunanId
    }
    setForm({
      mode: 'edit',
      ruleId: r.id,
      kode: r.kode,
      operator: r.operator,
      pilihan,
      outputId: r.outputId,
      aktif: r.aktif,
    })
  }

  const drafForm = useMemo(() => (form ? drafDariForm(form) : null), [form])

  const validasiForm = useMemo(
    () => (form && drafForm ? validasiDrafRule(drafForm, modelMamdani, form.ruleId) : null),
    [form, drafForm, modelMamdani],
  )

  const pratinjauForm = useMemo(
    () =>
      form && drafForm
        ? hitungPratinjauAktivasiRule(kandidat, modelMamdani, drafForm.operator, drafForm.kondisi)
        : null,
    [form, drafForm, kandidat, modelMamdani],
  )

  const simpanForm = async () => {
    if (!form || !drafForm || !validasiForm?.valid) return
    const nextModel =
      form.mode === 'tambah'
        ? tambahRuleKeModel(modelMamdani, drafForm)
        : perbaruiRuleDiModel(modelMamdani, form.ruleId!, drafForm)
    await simpanModel(nextModel, T.tersimpan)
    setForm(null)
  }

  const konfirmasiHapus = async () => {
    if (!hapusTarget) return
    const nextModel = hapusRuleDariModel(modelMamdani, hapusTarget.id)
    await simpanModel(nextModel, `${hapusTarget.kode}: ${T.hapusSukses}`)
    setHapusTarget(null)
  }

  const jumlahAktif = modelMamdani.rule.filter((r) => r.aktif).length

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge tone="neutral">
            <span className="num">{modelMamdani.rule.length} rule ({jumlahAktif} aktif)</span>
          </Badge>
          {cakupan.belumTercakup === 0 ? (
            <Badge tone="ok">{T.cakupanLengkap}</Badge>
          ) : (
            <Badge tone="warn">
              <span className="num">
                {cakupan.belumTercakup} dari {cakupan.total} kombinasi belum tercakup
              </span>
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => void simpanModel(pulihkanRuleBawaanDiModel(modelMamdani), T.pulihSukses)}
          >
            <RotateCcw className="size-4" aria-hidden />
            {T.pulihkan}
          </Button>
          <Button type="button" onClick={bukaTambah}>
            <Plus className="size-4" aria-hidden />
            {T.tambah}
          </Button>
        </div>
      </div>

      {cakupan.belumTercakup > 0 && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-warn bg-warn/10 p-3 text-sm text-warn"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p className="num">
            {T.cakupanKurang} ({cakupan.belumTercakup} dari {cakupan.total} kombinasi belum tercakup rule aktif).
          </p>
        </div>
      )}

      {pesanStatus && (
        <p role="status" className="text-sm font-medium text-ok">
          {pesanStatus}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
        <Input
          label={T.cariLabel}
          placeholder={T.cariPlaceholder}
          value={cari}
          onChange={(e) => {
            setCari(e.target.value)
            setHalaman(1)
          }}
        />
        <Select
          label={T.filterOutputLabel}
          value={filterOutput}
          onChange={(e) => {
            setFilterOutput(e.target.value)
            setHalaman(1)
          }}
        >
          <option value="">{T.semuaOutput}</option>
          {modelMamdani.output.himpunan.map((h) => (
            <option key={h.id} value={h.id}>{h.label}</option>
          ))}
        </Select>
      </div>

      {halamanIni.length === 0 ? (
        <div className="rounded-md border border-dashed border-line p-6 text-center text-sm text-muted">
          {modelMamdani.rule.length === 0 ? T.kosongRule : T.kosongFilter}
        </div>
      ) : (
        <ul className="grid gap-2">
          {halamanIni.map(({ rule, teks }) => (
            <li
              key={rule.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-bg/40 p-3 ${
                rule.aktif ? '' : 'opacity-60'
              }`}
            >
              <div className="grid gap-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="num font-semibold">{rule.kode}</span>
                  <Badge tone={rule.aktif ? 'ok' : 'neutral'}>
                    {rule.aktif ? T.aktif : T.nonaktif}
                  </Badge>
                  <span>{teks.antecedent}</span>
                  <span className="text-muted">THEN {modelMamdani.output.nama ?? 'Kelayakan'} =</span>
                  <Badge tone={toneOutput(rule.outputId)}>{teks.outputLabel}</Badge>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  aria-pressed={rule.aktif}
                  onClick={() =>
                    void simpanModel(toggleAktifRuleDiModel(modelMamdani, rule.id), T.tersimpan)
                  }
                  className="h-9 px-2.5 text-xs"
                >
                  {rule.aktif ? T.nonaktif : T.aktif}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={`${T.edit} ${rule.kode}`}
                  onClick={() => bukaEdit(rule)}
                  className="h-9 px-2.5 text-xs"
                >
                  <Pencil className="size-3.5" aria-hidden />
                  {T.edit}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={`${T.duplikat} ${rule.kode}`}
                  onClick={() =>
                    void simpanModel(duplikatRuleDiModel(modelMamdani, rule.id), `${rule.kode}: ${T.duplikatSukses}`)
                  }
                  className="h-9 px-2.5 text-xs"
                >
                  <Copy className="size-3.5" aria-hidden />
                  {T.duplikat}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={`${T.hapus} ${rule.kode}`}
                  onClick={() => setHapusTarget(rule)}
                  className="h-9 px-2.5 text-xs text-bad"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                  {T.hapus}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tersaring.length > PER_HALAMAN && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="num text-muted">
            Halaman {halAktif} dari {totalHalaman} ({tersaring.length} rule)
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={halAktif <= 1}
              onClick={() => setHalaman((p) => Math.max(1, p - 1))}
              className="h-9 px-3 text-xs"
            >
              <ChevronLeft className="size-4" aria-hidden />
              {T.sebelumnya}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={halAktif >= totalHalaman}
              onClick={() => setHalaman((p) => Math.min(totalHalaman, p + 1))}
              className="h-9 px-3 text-xs"
            >
              {T.berikutnya}
              <ChevronRight className="size-4" aria-hidden />
            </Button>
          </div>
        </div>
      )}

      <Dialog
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.mode === 'edit' ? `${T.dialogEdit} ${form.kode}` : T.dialogTambah}
      >
        {form && (
          <div className="grid gap-4">
            <Select
              label={T.operatorLabel}
              value={form.operator}
              onChange={(e) => setForm({ ...form, operator: e.target.value as OperatorRule })}
            >
              <option value="AND">AND (semua kondisi terpenuhi)</option>
              <option value="OR">OR (minimal satu kondisi terpenuhi)</option>
            </Select>

            <div className="grid gap-3 sm:grid-cols-2">
              {modelMamdani.input.map((kr) => (
                <Select
                  key={kr.kode}
                  label={`${kr.kode} · ${kr.nama ?? kr.kode}`}
                  value={form.pilihan[kr.kode]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      pilihan: { ...form.pilihan, [kr.kode]: e.target.value },
                    })
                  }
                >
                  <option value="">{T.kriteriaKosong}</option>
                  {kr.himpunan.map((h) => (
                    <option key={h.id} value={h.id}>{h.label}</option>
                  ))}
                </Select>
              ))}
            </div>

            <Select
              label={T.outputLabel}
              value={form.outputId}
              onChange={(e) => setForm({ ...form, outputId: e.target.value })}
            >
              {modelMamdani.output.himpunan.map((h) => (
                <option key={h.id} value={h.id}>{h.label}</option>
              ))}
            </Select>

            <Checkbox
              label={T.aktif}
              checked={form.aktif}
              onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
            />

            {validasiForm && !validasiForm.valid && validasiForm.galat && (
              <p role="alert" className="rounded-md border border-bad bg-bad/10 p-2.5 text-xs font-medium text-bad">
                {validasiForm.galat}
              </p>
            )}

            {pratinjauForm && (
              <div className="grid gap-1.5 rounded-md border border-line bg-bg/40 p-3 text-xs">
                <p className="font-semibold">{T.pratinjauJudul}</p>
                {pratinjauForm.jumlahTotal === 0 ? (
                  <p className="text-muted">{T.pratinjauKosong}</p>
                ) : (
                  <>
                    <p className="num text-fg">
                      <strong>{pratinjauForm.jumlahAktif}</strong> dari{' '}
                      <strong>{pratinjauForm.jumlahTotal}</strong> kandidat mengaktifkan rule ini
                    </p>
                    {pratinjauForm.teratas.length === 0 ? (
                      <p className="text-muted">{T.pratinjauNol}</p>
                    ) : (
                      <ul className="num grid gap-1 pt-1 text-muted">
                        {pratinjauForm.teratas.map((item) => (
                          <li key={item.kandidat.id} className="flex justify-between gap-2">
                            <span>
                              {item.kandidat.kode} – {item.kandidat.nama}
                            </span>
                            <span className="font-semibold text-fg">
                              α = {item.alpha.toFixed(4).replace('.', ',')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="secondary" onClick={() => setForm(null)}>
                {T.batal}
              </Button>
              <Button
                type="button"
                disabled={!validasiForm?.valid}
                onClick={() => void simpanForm()}
              >
                {T.simpan}
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={!!hapusTarget}
        onClose={() => setHapusTarget(null)}
        title={T.dialogHapusJudul}
      >
        {hapusTarget && (
          <div className="grid gap-4 text-sm">
            <p>{T.dialogHapusIsi}</p>
            <p className="rounded-md border border-line bg-bg/40 p-3 text-xs">
              <strong className="num">{hapusTarget.kode}</strong> —{' '}
              {formatTeksRule(hapusTarget, modelMamdani).antecedent}{' '}
              {formatTeksRule(hapusTarget, modelMamdani).consequent}
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setHapusTarget(null)}>
                {T.batal}
              </Button>
              <Button type="button" onClick={() => void konfirmasiHapus()}>
                {T.konfirmasiHapus}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}
