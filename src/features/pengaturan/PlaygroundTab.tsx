import { useMemo, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Badge, Button, Slider } from '@/components/ui'
import { useData } from '@/data/store'
import { inferensiMamdaniNilai, type NilaiKriteria } from '@/engine'
import { S } from '@/lib/strings'
import { GrafikAgregasiMamdani } from '../hasil/GrafikAgregasiMamdani'
import { formatTeksRule, toneOutputId } from './ruleStudio'

const T = S.pengaturan.mamdaniModel.playground

const NILAI_AWAL: NilaiKriteria = {
  C1: 3.65,
  C2: 80,
  C3: 78,
  C4: 18,
}

const fmtAngka = (n: number, digit = 4) => (Number.isFinite(n) ? n.toFixed(digit).replace('.', ',') : '–')
const fmtSkor = (n: number) => (Number.isFinite(n) ? n.toFixed(2).replace('.', ',') : '–')

export function PlaygroundTab() {
  const { modelMamdani } = useData()
  const [nilai, setNilai] = useState<NilaiKriteria>(NILAI_AWAL)

  const hasil = useMemo(
    () => inferensiMamdaniNilai(nilai, modelMamdani),
    [nilai, modelMamdani],
  )

  const aturanUrut = useMemo(
    () =>
      [...hasil.aturanAktif].sort(
        (a, b) => b.alpha - a.alpha || a.kode.localeCompare(b.kode, 'id'),
      ),
    [hasil.aturanAktif],
  )

  const petaAlpha = useMemo(
    () => new Map(hasil.aturanAktif.map((a) => [a.id, a.alpha])),
    [hasil.aturanAktif],
  )

  const outputTerpilih = modelMamdani.output.himpunan.find((h) => h.label === hasil.label)
  const jumlahTidakAktif = Math.max(0, modelMamdani.rule.length - hasil.aturanAktif.length)

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="max-w-2xl text-sm text-muted">{T.lead}</p>
        <Button type="button" variant="ghost" onClick={() => setNilai(NILAI_AWAL)}>
          <RotateCcw className="size-4" aria-hidden />
          {T.reset}
        </Button>
      </div>

      <div className="grid gap-4 rounded-md border border-line bg-bg/40 p-4 sm:grid-cols-2">
        <Slider
          label="C1 · IPK"
          value={nilai.C1}
          min={0}
          max={4}
          step={0.01}
          onChange={(v) => setNilai((prev) => ({ ...prev, C1: v }))}
        />
        <Slider
          label="C2 · Tes Teknis"
          value={nilai.C2}
          min={0}
          max={100}
          step={1}
          onChange={(v) => setNilai((prev) => ({ ...prev, C2: v }))}
        />
        <Slider
          label="C3 · Microteaching"
          value={nilai.C3}
          min={0}
          max={100}
          step={1}
          onChange={(v) => setNilai((prev) => ({ ...prev, C3: v }))}
        />
        <Slider
          label="C4 · Beban SKS"
          value={nilai.C4}
          min={0}
          max={24}
          step={1}
          suffix=" SKS"
          onChange={(v) => setNilai((prev) => ({ ...prev, C4: v }))}
        />
      </div>

      <section className="grid gap-3">
        <h3 className="font-display text-xl">{T.derajatJudul}</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {modelMamdani.input.map((kr) => {
            const d = hasil.derajatMamdani[kr.kode]
            return (
              <div key={kr.kode} className="grid gap-2 rounded-md border border-line bg-bg/40 p-3">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold">{kr.kode} · {kr.nama ?? kr.kode}</span>
                  <span className="num text-muted">{fmtSkor(d.nilaiTerjepit)}</span>
                </div>
                <ul className="grid gap-1.5 text-xs">
                  {d.daftar.map((item) => (
                    <li key={item.himpunanId} className="grid gap-0.5">
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">{item.label}</span>
                        <span className="num font-semibold">{fmtAngka(item.mu, 4)}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-line/40">
                        <div
                          className="h-full rounded-full bg-accent transition-[width] duration-150"
                          style={{ width: `${Math.round(item.mu * 100)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      <section className="grid gap-4 rounded-md border border-line bg-bg/40 p-4">
        <h3 className="font-display text-xl">{T.hasilJudul}</h3>
        <GrafikAgregasiMamdani
          output={modelMamdani.output}
          kurvaAgregat={hasil.kurvaAgregat}
          centroid={hasil.skor}
          labelAria="Grafik agregasi dan centroid Playground Fuzzy Mamdani"
        />
        <dl className="num grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted">{T.luasLabel}</dt>
          <dd className="font-semibold">{fmtAngka(hasil.luasAgregat, 4)}</dd>
          <dt className="text-muted">{T.momenLabel}</dt>
          <dd className="font-semibold">{fmtAngka(hasil.momenAgregat, 4)}</dd>
          <dt className="text-muted">{T.skorLabel}</dt>
          <dd className="font-display text-2xl font-semibold text-fg">{fmtSkor(hasil.skor)}</dd>
          <dt className="text-muted">{T.labelKeluaran}</dt>
          <dd>
            <Badge tone={toneOutputId(outputTerpilih?.id ?? '')}>{hasil.label}</Badge>
          </dd>
          <dt className="text-muted">{T.confidenceLabel}</dt>
          <dd className="font-semibold">{(hasil.confidence * 100).toFixed(1).replace('.', ',')}%</dd>
        </dl>
        {hasil.netral && (
          <p role="status" className="text-sm font-medium text-warn">
            {T.netral}
          </p>
        )}
      </section>

      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl">{T.ruleAktifJudul}</h3>
          <div className="num flex flex-wrap gap-2 text-xs">
            <Badge tone="ok">{aturanUrut.length} rule aktif</Badge>
            <Badge tone="neutral">{jumlahTidakAktif} rule tidak aktif</Badge>
          </div>
        </div>
        {aturanUrut.length === 0 ? (
          <p className="rounded-md border border-dashed border-line p-4 text-center text-sm text-muted">
            {T.ruleAktifKosong}
          </p>
        ) : (
          <ul className="grid gap-2">
            {aturanUrut.map((a) => {
              const teks = formatTeksRule(a, modelMamdani)
              return (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-bg/40 px-3 py-2 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="num font-semibold">{a.kode}</span>
                    <span>{teks.antecedent}</span>
                    <span className="text-muted">{teks.consequent}</span>
                    <Badge tone={toneOutputId(a.outputId)}>{a.outputLabel}</Badge>
                  </div>
                  <span className="num text-xs font-semibold text-fg">α = {fmtAngka(a.alpha, 4)}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="grid gap-2">
        <div>
          <h3 className="font-display text-xl">{T.heatmapJudul}</h3>
          <p className="text-xs text-muted">{T.heatmapHint}</p>
        </div>
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-9">
          {modelMamdani.rule.map((r) => {
            const alpha = petaAlpha.get(r.id) ?? 0
            const persenTint = Math.round(14 + alpha * 44)
            return (
              <div
                key={r.id}
                title={`${r.kode}: α = ${fmtAngka(alpha, 4)} (${r.aktif ? 'Aktif' : 'Nonaktif'})`}
                className={`num grid gap-0.5 rounded border px-1.5 py-1 text-center text-[11px] ${
                  alpha > 0
                    ? 'border-accent text-fg font-semibold'
                    : r.aktif
                      ? 'border-line bg-bg/40 text-muted'
                      : 'border-line bg-bg/20 text-muted opacity-50'
                }`}
                style={
                  alpha > 0
                    ? { backgroundColor: `color-mix(in srgb, var(--accent) ${persenTint}%, var(--surface))` }
                    : undefined
                }
              >
                <span>{r.kode}</span>
                <span className="text-[10px] opacity-85">{alpha > 0 ? alpha.toFixed(2).replace('.', ',') : '0'}</span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
