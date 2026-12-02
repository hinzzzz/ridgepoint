import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Badge, Button, Card, Select } from '@/components/ui'
import { useData } from '@/data/store'
import { KODE_KRITERIA, type HasilSpk } from '@/engine'
import { KRITERIA } from '@/lib/kriteria'
import { S } from '@/lib/strings'
import { formatTeksRule, toneOutputId } from '../pengaturan/ruleStudio'
import { GrafikAgregasiMamdani } from './GrafikAgregasiMamdani'
import { fmtAngka, fmtSkorFuzzy } from './logika'

const T = S.hasil.fuzzy

export function FuzzyTab({ hasil }: { hasil: HasilSpk }) {
  const { modelMamdani } = useData()
  const daftar = hasil.konsensus.map((k) => k.kandidat)
  const [idxDipilih, setIdxDipilih] = useState(0)
  const idx = Math.min(idxDipilih, Math.max(0, daftar.length - 1))
  const kandidat = daftar[idx]

  const sug = hasil.sugeno.rincian.find((r) => r.kandidat.id === kandidat.id)
  const mam = hasil.mamdani.rincian.find((r) => r.kandidat.id === kandidat.id)
  if (!sug || !mam) return null

  const aturanMamdaniUrut = [...(mam.aturanAktif ?? [])].sort(
    (a, b) => b.alpha - a.alpha || a.kode.localeCompare(b.kode, 'id'),
  )
  const outputTerpilih = modelMamdani.output.himpunan.find((h) => h.label === mam.label)

  return (
    <div className="grid gap-6">
      <Card className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-[16rem] flex-1">
          <Select
            label={T.pilihKandidat}
            value={idx}
            onChange={(e) => setIdxDipilih(Number(e.target.value))}
          >
            {daftar.map((k, i) => (
              <option key={k.id} value={i}>{k.kode} – {k.nama}</option>
            ))}
          </Select>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" aria-label={T.sebelumnya} disabled={idx === 0} onClick={() => setIdxDipilih((i) => Math.max(0, i - 1))}>
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <Button type="button" variant="secondary" aria-label={T.berikutnya} disabled={idx >= daftar.length - 1} onClick={() => setIdxDipilih((i) => Math.min(daftar.length - 1, i + 1))}>
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      </Card>

      <Card className="grid gap-3">
        <h2 className="font-display text-2xl">{T.bagian1}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">Kriteria</th>
                <th className="px-2 py-2 text-right font-medium">Nilai Mentah</th>
                <th className="px-2 py-2 text-right font-medium">μ BAIK</th>
                <th className="py-2 pl-3 text-right font-medium">μ BURUK</th>
              </tr>
            </thead>
            <tbody>
              {KODE_KRITERIA.map((k, i) => (
                <tr key={k} className="border-t border-line">
                  <td className="py-2 pr-3 font-medium">{k} {KRITERIA[i].nama}</td>
                  <td className="num px-2 py-2 text-right">{sug.derajat[k].nilaiMentah}</td>
                  <td className="num px-2 py-2 text-right font-semibold">{fmtAngka(sug.derajat[k].baik, 4)}</td>
                  <td className="num py-2 pl-3 text-right">{fmtAngka(sug.derajat[k].buruk, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="grid gap-3">
        <h2 className="font-display text-2xl">{T.bagian2}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[42rem] text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-2 font-medium">#</th>
                {KODE_KRITERIA.map((k) => <th key={k} className="px-2 py-2 font-medium">{k}</th>)}
                <th className="px-2 py-2 text-right font-medium">α (min)</th>
                <th className="px-2 py-2 text-right font-medium">z<sub>r</sub></th>
                <th className="px-2 py-2 text-right font-medium">α × z<sub>r</sub></th>
                <th className="py-2 pl-3 text-right font-medium">Konsekuen Mamdani</th>
              </tr>
            </thead>
            <tbody>
              {sug.aturan.map((a) => (
                <tr key={a.nomor} className={`border-t border-line ${a.alpha === 0 ? 'text-muted opacity-60' : ''}`}>
                  <td className="num py-1.5 pr-2">{a.nomor}</td>
                  {KODE_KRITERIA.map((k) => (
                    <td key={k} className="px-2 py-1.5 text-xs font-medium">{a.kombinasi[k]}</td>
                  ))}
                  <td className="num px-2 py-1.5 text-right">{fmtAngka(a.alpha, 4)}</td>
                  <td className="num px-2 py-1.5 text-right">{fmtAngka(a.zr, 4)}</td>
                  <td className="num px-2 py-1.5 text-right">{fmtAngka(a.alphaZr, 4)}</td>
                  <td className="py-1.5 pl-3 text-right">
                    <Badge tone={a.kategoriMamdani === 'TINGGI' ? 'ok' : a.kategoriMamdani === 'SEDANG' ? 'neutral' : 'warn'}>
                      {a.kategoriMamdani}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="grid content-start gap-3">
          <h2 className="font-display text-2xl">{T.bagian3}</h2>
          <dl className="num grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted">Σα</dt>
            <dd className="font-semibold">{fmtAngka(sug.sumAlpha, 4)}</dd>
            <dt className="text-muted">Σ(α × z<sub>r</sub>)</dt>
            <dd className="font-semibold">{fmtAngka(sug.sumAlphaZr, 4)}</dd>
            <dt className="text-muted">Skor Sugeno (0–100)</dt>
            <dd className="font-display text-2xl font-semibold text-fg">{fmtSkorFuzzy(sug.skor)}</dd>
          </dl>
          {sug.netral && <p className="text-xs text-warn">{T.netral}</p>}
        </Card>

        <Card className="grid gap-3">
          <h2 className="font-display text-2xl">{T.bagian4}</h2>
          <GrafikAgregasiMamdani
            output={modelMamdani.output}
            kurvaAgregat={mam.kurvaAgregat}
            centroid={mam.skor}
            labelAria={`Grafik agregasi Mamdani dan garis centroid untuk ${kandidat.kode}`}
          />
          <dl className="num grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted">Luas agregat (Σμ(x))</dt>
            <dd className="font-semibold">{fmtAngka(mam.luasAgregat, 4)}</dd>
            <dt className="text-muted">Momen agregat (Σx·μ(x))</dt>
            <dd className="font-semibold">{fmtAngka(mam.momenAgregat, 4)}</dd>
            <dt className="text-muted">Skor Mamdani (Centroid)</dt>
            <dd className="font-display text-2xl font-semibold text-fg">{fmtSkorFuzzy(mam.skor)}</dd>
            <dt className="text-muted">{T.mamdaniLabel}</dt>
            <dd>
              <Badge tone={toneOutputId(outputTerpilih?.id ?? '')}>{mam.label ?? '–'}</Badge>
            </dd>
            <dt className="text-muted">{T.mamdaniConfidence}</dt>
            <dd className="font-semibold">
              {mam.confidence !== undefined ? `${(mam.confidence * 100).toFixed(1).replace('.', ',')}%` : '–'}
            </dd>
          </dl>
          {mam.netral && <p role="status" className="text-xs font-medium text-warn">{T.mamdaniNetral}</p>}
        </Card>
      </div>

      <Card className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl">{T.mamdaniRuleJudul}</h2>
          <Badge tone={aturanMamdaniUrut.length > 0 ? 'ok' : 'warn'}>
            <span className="num">{aturanMamdaniUrut.length} rule aktif</span>
          </Badge>
        </div>
        {mam.netral || aturanMamdaniUrut.length === 0 ? (
          <p role="status" className="rounded-md border border-dashed border-line p-4 text-center text-sm text-warn">
            {T.mamdaniNetral}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">Kode</th>
                  <th className="px-2 py-2 font-medium">Kondisi</th>
                  <th className="px-2 py-2 font-medium">Output</th>
                  <th className="py-2 pl-3 text-right font-medium">α</th>
                </tr>
              </thead>
              <tbody>
                {aturanMamdaniUrut.map((a) => {
                  const teks = formatTeksRule(a, modelMamdani)
                  return (
                    <tr key={a.id} className="border-t border-line">
                      <td className="num py-2 pr-3 font-semibold">{a.kode}</td>
                      <td className="px-2 py-2">{teks.antecedent}</td>
                      <td className="px-2 py-2">
                        <Badge tone={toneOutputId(a.outputId)}>{a.outputLabel}</Badge>
                      </td>
                      <td className="num py-2 pl-3 text-right font-semibold">{fmtAngka(a.alpha, 4)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
