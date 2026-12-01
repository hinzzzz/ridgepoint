import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Badge, Button, Card, Select } from '@/components/ui'
import { KODE_KRITERIA, muOutputMamdani, type HasilSpk, type TitikKurva } from '@/engine'
import { KRITERIA } from '@/lib/kriteria'
import { S } from '@/lib/strings'
import { fmtAngka, fmtSkorFuzzy } from './logika'

const T = S.hasil.fuzzy

function GrafikMamdani({
  kurvaAgregat,
  centroid,
  kode,
}: {
  kurvaAgregat: readonly TitikKurva[]
  centroid: number
  kode: string
}) {
  const W = 640
  const H = 220
  const PAD = { l: 38, r: 18, t: 18, b: 30 }
  const PW = W - PAD.l - PAD.r
  const PH = H - PAD.t - PAD.b
  const sx = (x: number) => PAD.l + (x / 100) * PW
  const sy = (mu: number) => PAD.t + (1 - mu) * PH

  const pathMf = (kat: 'RENDAH' | 'SEDANG' | 'TINGGI') =>
    [0, 25, 50, 75, 100]
      .map((x, i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(1)} ${sy(muOutputMamdani(kat, x)).toFixed(1)}`)
      .join(' ')

  const areaPts = kurvaAgregat.map((p) => `${sx(p.x).toFixed(1)},${sy(p.mu).toFixed(1)}`).join(' ')
  const areaPolygon = `${sx(0).toFixed(1)},${sy(0).toFixed(1)} ${areaPts} ${sx(100).toFixed(1)},${sy(0).toFixed(1)}`
  const linePath = kurvaAgregat.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)} ${sy(p.mu).toFixed(1)}`).join(' ')
  const cx = sx(centroid)

  return (
    <figure className="grid gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-3xl" role="img" aria-label={`Grafik agregasi Mamdani dan garis centroid untuk ${kode}`}>
        <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={PAD.t + PH} stroke="var(--line)" strokeWidth="1" />
        <line x1={PAD.l} y1={PAD.t + PH} x2={PAD.l + PW} y2={PAD.t + PH} stroke="var(--line)" strokeWidth="1" />
        {[0, 0.5, 1].map((y) => (
          <g key={y}>
            <line x1={PAD.l} y1={sy(y)} x2={PAD.l + PW} y2={sy(y)} stroke="var(--line)" strokeDasharray="2 3" opacity="0.6" />
            <text x={PAD.l - 6} y={sy(y) + 3.5} textAnchor="end" fontSize="10" fill="var(--muted)">{String(y).replace('.', ',')}</text>
          </g>
        ))}
        {[0, 25, 50, 75, 100].map((x) => (
          <text key={x} x={sx(x)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--muted)">{x}</text>
        ))}
        <path d={pathMf('RENDAH')} fill="none" stroke="var(--bad)" strokeWidth="1.3" strokeDasharray="4 3" opacity="0.7" />
        <path d={pathMf('SEDANG')} fill="none" stroke="var(--warn)" strokeWidth="1.3" strokeDasharray="4 3" opacity="0.7" />
        <path d={pathMf('TINGGI')} fill="none" stroke="var(--ok)" strokeWidth="1.3" strokeDasharray="4 3" opacity="0.7" />
        <polygon points={areaPolygon} fill="var(--sky)" opacity="0.35" />
        <path d={linePath} fill="none" stroke="var(--sky-700)" strokeWidth="2.2" />
        <line x1={cx} y1={PAD.t - 4} x2={cx} y2={PAD.t + PH} stroke="var(--primary)" strokeWidth="2.4" />
        <text x={Math.min(PAD.l + PW - 45, Math.max(PAD.l + 45, cx))} y={PAD.t - 6} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--fg)">
          Centroid = {fmtSkorFuzzy(centroid)}
        </text>
      </svg>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span>Area biru = agregasi (max)</span>
        <span>Garis tegak = centroid Mamdani ({fmtSkorFuzzy(centroid)})</span>
        <span>Garis putus-putus = RENDAH, SEDANG, TINGGI</span>
      </figcaption>
    </figure>
  )
}

export function FuzzyTab({ hasil }: { hasil: HasilSpk }) {
  const daftar = hasil.konsensus.map((k) => k.kandidat)
  const [idxDipilih, setIdxDipilih] = useState(0)
  const idx = Math.min(idxDipilih, Math.max(0, daftar.length - 1))
  const kandidat = daftar[idx]

  const sug = hasil.sugeno.rincian.find((r) => r.kandidat.id === kandidat.id)
  const mam = hasil.mamdani.rincian.find((r) => r.kandidat.id === kandidat.id)
  if (!sug || !mam) return null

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
          <GrafikMamdani kurvaAgregat={mam.kurvaAgregat} centroid={mam.skor} kode={kandidat.kode} />
          <dl className="num grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">Luas agregat (Σμ(x))</dt>
            <dd className="font-semibold">{fmtAngka(mam.luasAgregat, 4)}</dd>
            <dt className="text-muted">Momen agregat (Σx·μ(x))</dt>
            <dd className="font-semibold">{fmtAngka(mam.momenAgregat, 4)}</dd>
            <dt className="text-muted">Skor Mamdani (Centroid)</dt>
            <dd className="font-display text-2xl font-semibold text-fg">{fmtSkorFuzzy(mam.skor)}</dd>
          </dl>
          {mam.netral && <p className="text-xs text-warn">{T.netral}</p>}
        </Card>
      </div>
    </div>
  )
}
