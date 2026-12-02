import { Fragment, useEffect, useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { Badge, Button, Card, Tabs } from '@/components/ui'
import { useData } from '@/data/store'
import {
  salinModelMamdani,
  validasiParameterHimpunan,
  type HimpunanFuzzy,
  type ModelMamdani,
  type TipeKurvaFuzzy,
} from '@/engine'
import type { KodeKriteria } from '@/lib/kriteria'
import { S } from '@/lib/strings'
import { KurvaMamdaniKecil } from './KurvaMamdaniKecil'
import { PlaygroundTab } from './PlaygroundTab'
import { RuleStudioTab } from './RuleStudioTab'

const T = S.pengaturan.mamdaniModel

interface BarisDraf {
  kunci: string
  kelompok: 'input' | 'output'
  kriteria?: KodeKriteria
  variabelLabel: string
  himpunanId: string
  label: string
  tipe: TipeKurvaFuzzy
  a: string
  b: string
  c: string
  d: string
  kotor: boolean
}

const TIPE_KURVA: readonly TipeKurvaFuzzy[] = ['left', 'right', 'tri', 'trap']

function angkaKeTeks(n?: number): string {
  return typeof n === 'number' && Number.isFinite(n) ? String(n) : ''
}

function parseAngka(teks: string): number | null {
  const bersih = teks.trim().replace(',', '.')
  if (bersih === '') return null
  const v = Number(bersih)
  return Number.isFinite(v) ? v : null
}

function bentukBaris(model: ModelMamdani): BarisDraf[] {
  const out: BarisDraf[] = []
  for (const kr of model.input) {
    for (const h of kr.himpunan) {
      out.push({
        kunci: `${kr.kode}:${h.id}`,
        kelompok: 'input',
        kriteria: kr.kode,
        variabelLabel: `${kr.kode} · ${kr.nama ?? kr.kode}`,
        himpunanId: h.id,
        label: h.label,
        tipe: h.tipe,
        a: angkaKeTeks(h.a),
        b: angkaKeTeks(h.b),
        c: angkaKeTeks(h.c),
        d: angkaKeTeks(h.d),
        kotor: false,
      })
    }
  }
  for (const h of model.output.himpunan) {
    out.push({
      kunci: `OUT:${h.id}`,
      kelompok: 'output',
      variabelLabel: T.variabelOutput,
      himpunanId: h.id,
      label: h.label,
      tipe: h.tipe,
      a: angkaKeTeks(h.a),
      b: angkaKeTeks(h.b),
      c: angkaKeTeks(h.c),
      d: angkaKeTeks(h.d),
      kotor: false,
    })
  }
  return out
}

function validasiBaris(baris: BarisDraf): { himpunan: HimpunanFuzzy | null; galat: string | null } {
  const a = parseAngka(baris.a)
  const b = parseAngka(baris.b)
  const perluC = baris.tipe === 'tri' || baris.tipe === 'trap'
  const perluD = baris.tipe === 'trap'
  const c = perluC ? parseAngka(baris.c) : undefined
  const d = perluD ? parseAngka(baris.d) : undefined

  if (a === null || b === null || (perluC && c === null) || (perluD && d === null)) {
    return { himpunan: null, galat: T.galatAngka }
  }

  const kandidat: HimpunanFuzzy = {
    id: baris.himpunanId,
    label: baris.label,
    tipe: baris.tipe,
    a,
    b,
    ...(c !== undefined && c !== null ? { c } : {}),
    ...(d !== undefined && d !== null ? { d } : {}),
  }

  const galat = validasiParameterHimpunan(kandidat)
  return galat ? { himpunan: null, galat } : { himpunan: kandidat, galat: null }
}

function SubTabHimpunan() {
  const { modelMamdani, simpanModelMamdaniAktif, pulihkanModelMamdani } = useData()
  const [barisList, setBarisList] = useState<BarisDraf[]>(() => bentukBaris(modelMamdani))
  const [barisTersimpan, setBarisTersimpan] = useState<string | null>(null)
  const [pesanStatus, setPesanStatus] = useState<string | null>(null)

  useEffect(() => {
    setBarisList(bentukBaris(modelMamdani))
  }, [modelMamdani])

  const ubahBaris = (kunci: string, patch: Partial<BarisDraf>) => {
    setBarisTersimpan(null)
    setPesanStatus(null)
    setBarisList((prev) =>
      prev.map((b) => {
        if (b.kunci !== kunci) return b
        const next: BarisDraf = { ...b, ...patch, kotor: true }
        if (patch.tipe) {
          if (patch.tipe === 'left' || patch.tipe === 'right') {
            next.c = ''
            next.d = ''
          } else if (patch.tipe === 'tri') {
            next.d = ''
          }
        }
        return next
      }),
    )
  }

  const simpanBaris = async (baris: BarisDraf) => {
    const { himpunan, galat } = validasiBaris(baris)
    if (!himpunan || galat) return

    const nextModel = salinModelMamdani(modelMamdani)
    if (baris.kelompok === 'input' && baris.kriteria) {
      const kr = nextModel.input.find((x) => x.kode === baris.kriteria)
      if (!kr) return
      const idx = kr.himpunan.findIndex((h) => h.id === baris.himpunanId)
      if (idx < 0) return
      kr.himpunan[idx] = himpunan
    } else {
      const idx = nextModel.output.himpunan.findIndex((h) => h.id === baris.himpunanId)
      if (idx < 0) return
      nextModel.output.himpunan[idx] = himpunan
    }

    const ok = await simpanModelMamdaniAktif(nextModel)
    setBarisTersimpan(baris.kunci)
    setPesanStatus(ok ? `${baris.variabelLabel} · ${baris.label}: ${T.tersimpanBaris}` : T.simpanGagal)
  }

  const pulihkan = async () => {
    await pulihkanModelMamdani()
    setBarisTersimpan(null)
    setPesanStatus(T.pulihSukses)
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {pesanStatus ? (
          <p role="status" className="text-sm font-medium text-ok">{pesanStatus}</p>
        ) : (
          <span />
        )}
        <Button type="button" variant="ghost" onClick={() => void pulihkan()}>
          <RotateCcw className="size-4" aria-hidden />
          {T.pulihkan}
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[46rem] border-collapse text-sm">
          <thead>
            <tr className="text-muted">
              <th className="py-2 pr-3 text-left font-medium">{T.kolomVariabel}</th>
              <th className="px-2 py-2 text-left font-medium">{T.kolomHimpunan}</th>
              <th className="px-2 py-2 text-left font-medium">{T.kolomTipe}</th>
              <th className="px-2 py-2 text-right font-medium">a</th>
              <th className="px-2 py-2 text-right font-medium">b</th>
              <th className="px-2 py-2 text-right font-medium">c</th>
              <th className="px-2 py-2 text-right font-medium">d</th>
              <th className="py-2 pl-3 text-right font-medium">{T.kolomAksi}</th>
            </tr>
          </thead>
          <tbody>
            {barisList.map((b) => {
              const nonaktifC = b.tipe === 'left' || b.tipe === 'right'
              const nonaktifD = b.tipe !== 'trap'
              const { galat } = validasiBaris(b)
              const baruDisimpan = barisTersimpan === b.kunci && !b.kotor
              const kelasInput = (nonaktif: boolean) =>
                `num h-9 w-20 rounded-md border px-2 text-right text-sm ${
                  nonaktif
                    ? 'cursor-not-allowed border-line bg-line/20 text-muted opacity-50'
                    : galat
                      ? 'border-bad bg-surface'
                      : 'border-control bg-surface'
                }`
              return (
                <Fragment key={b.kunci}>
                  <tr className="border-t border-line">
                    <td className="py-2 pr-3 font-medium">{b.variabelLabel}</td>
                    <td className="px-2 py-2">{b.label}</td>
                    <td className="px-2 py-2">
                      <select
                        aria-label={`${b.variabelLabel} ${b.label} tipe`}
                        value={b.tipe}
                        onChange={(e) => ubahBaris(b.kunci, { tipe: e.target.value as TipeKurvaFuzzy })}
                        className="h-9 rounded-md border border-control bg-surface px-2 text-sm"
                      >
                        {TIPE_KURVA.map((tp) => (
                          <option key={tp} value={tp}>{T.tipeLabel[tp]}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2 text-right">
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${b.variabelLabel} ${b.label} parameter a`}
                        value={b.a}
                        onChange={(e) => ubahBaris(b.kunci, { a: e.target.value })}
                        className={kelasInput(false)}
                      />
                    </td>
                    <td className="px-2 py-2 text-right">
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${b.variabelLabel} ${b.label} parameter b`}
                        value={b.b}
                        onChange={(e) => ubahBaris(b.kunci, { b: e.target.value })}
                        className={kelasInput(false)}
                      />
                    </td>
                    <td className="px-2 py-2 text-right">
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${b.variabelLabel} ${b.label} parameter c`}
                        value={nonaktifC ? '' : b.c}
                        placeholder={nonaktifC ? '–' : undefined}
                        disabled={nonaktifC}
                        onChange={(e) => ubahBaris(b.kunci, { c: e.target.value })}
                        className={kelasInput(nonaktifC)}
                      />
                    </td>
                    <td className="px-2 py-2 text-right">
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${b.variabelLabel} ${b.label} parameter d`}
                        value={nonaktifD ? '' : b.d}
                        placeholder={nonaktifD ? '–' : undefined}
                        disabled={nonaktifD}
                        onChange={(e) => ubahBaris(b.kunci, { d: e.target.value })}
                        className={kelasInput(nonaktifD)}
                      />
                    </td>
                    <td className="py-2 pl-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {baruDisimpan && (
                          <Badge tone="ok">
                            <Check className="mr-1 size-3" aria-hidden />
                            {T.tersimpanBaris}
                          </Badge>
                        )}
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={!!galat || !b.kotor}
                          onClick={() => void simpanBaris(b)}
                          className="h-9 px-3 text-xs"
                        >
                          {T.simpanBaris}
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {galat && (
                    <tr>
                      <td colSpan={8} className="pb-2 text-xs text-bad" role="alert">
                        {galat}
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-2">
        <div>
          <h3 className="font-display text-xl">{T.kurvaJudul}</h3>
          <p className="text-xs text-muted">{T.kurvaHint}</p>
        </div>
        <KurvaMamdaniKecil model={modelMamdani} />
      </div>
    </div>
  )
}

export function ModelMamdaniCard() {
  return (
    <Card className="grid gap-4">
      <div>
        <h2 className="font-display text-2xl">{T.judul}</h2>
        <p className="mt-1 text-sm text-muted">{T.hint}</p>
      </div>
      <Tabs
        tabs={[
          { id: 'himpunan', label: T.tabHimpunan, content: <SubTabHimpunan /> },
          { id: 'rule', label: T.tabRule, content: <RuleStudioTab /> },
          { id: 'playground', label: T.tabPlayground, content: <PlaygroundTab /> },
        ]}
      />
    </Card>
  )
}
