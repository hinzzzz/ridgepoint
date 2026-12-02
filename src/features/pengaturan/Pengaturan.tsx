import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Badge, Button, Card, Input, Slider } from '@/components/ui'
import { buatPengaturanAwal, useHasil, type PengaturanSpk, type SumberBobot } from '@/data/hasil'
import { useData } from '@/data/store'
import {
  KODE_KRITERIA,
  MATRIKS_AHP_DEFAULT,
  hitungAhpBobot,
  jalankanSpk,
  type BobotKriteria,
} from '@/engine'
import { ATURAN_KONVERSI, KRITERIA, type KodeKriteria } from '@/lib/kriteria'
import { S } from '@/lib/strings'
import {
  BOBOT_MAKS,
  BOBOT_MIN,
  BOBOT_PERSEN_DEFAULT,
  LABEL_KRITERIA,
  TOTAL_BOBOT,
  desimalKePersen,
  persenKeDesimal,
  ringkasanBobotPersen,
  totalBobotPersen,
  ubahBobotPersen,
} from './bobot'
import { KurvaFuzzyKecil } from './KurvaFuzzyKecil'
import { ModelMamdaniCard } from './ModelMamdaniCard'

const T = S.pengaturan

const SKALA_SAATY: readonly { nilai: number; label: string }[] = [
  { nilai: 9, label: '9' },
  { nilai: 8, label: '8' },
  { nilai: 7, label: '7' },
  { nilai: 6, label: '6' },
  { nilai: 5, label: '5' },
  { nilai: 4, label: '4' },
  { nilai: 3, label: '3' },
  { nilai: 2, label: '2' },
  { nilai: 1, label: '1' },
  { nilai: 1 / 2, label: '1/2' },
  { nilai: 1 / 3, label: '1/3' },
  { nilai: 1 / 4, label: '1/4' },
  { nilai: 1 / 5, label: '1/5' },
  { nilai: 1 / 6, label: '1/6' },
  { nilai: 1 / 7, label: '1/7' },
  { nilai: 1 / 8, label: '1/8' },
  { nilai: 1 / 9, label: '1/9' },
]

const WARNA_BATANG: Record<KodeKriteria, string> = {
  C1: 'var(--primary)',
  C2: 'var(--sky-700)',
  C3: 'var(--sky)',
  C4: 'var(--slate-300)',
}

function formatPecahan(v: number): string {
  const cocok = SKALA_SAATY.find((s) => Math.abs(s.nilai - v) < 1e-4)
  return cocok ? cocok.label : v.toFixed(3).replace('.', ',')
}

function BatangBobot({ bobot }: { bobot: BobotKriteria }) {
  const total = totalBobotPersen(bobot)
  let x = 0
  return (
    <figure className="grid gap-2" aria-label={T.totalBobot}>
      <figcaption className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{T.totalBobot}</span>
        <span className="num font-semibold">{total}%</span>
      </figcaption>
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="h-4 w-full overflow-hidden rounded-md" role="img"
        aria-label={ringkasanBobotPersen(bobot)}>
        {KODE_KRITERIA.map((k) => {
          const w = (bobot[k] / TOTAL_BOBOT) * 100
          const el = <rect key={k} x={x} y={0} width={Math.max(0, w - 0.4)} height={10} style={{ fill: WARNA_BATANG[k] }} />
          x += w
          return el
        })}
      </svg>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {KODE_KRITERIA.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-sm" style={{ background: WARNA_BATANG[k] }} />
            {k} {LABEL_KRITERIA[k]} <span className="num font-semibold text-fg">{bobot[k]}%</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}

export function Pengaturan() {
  const { status, kandidat, kuotaLolos, ubahKuota, modelMamdani } = useData()
  const { tersimpan, simpan } = useHasil()
  const nav = useNavigate()

  const awal = useMemo<PengaturanSpk>(
    () => tersimpan?.pengaturan ?? buatPengaturanAwal(kuotaLolos),
    [tersimpan, kuotaLolos],
  )

  const [sumberBobot, setSumberBobot] = useState<SumberBobot>(awal.sumberBobot)
  const [bobotPersen, setBobotPersen] = useState<BobotKriteria>(awal.bobotPersen)
  const [matriksAhp, setMatriksAhp] = useState<number[][]>(() => awal.matriksAhp.map((r) => [...r]))
  const [kuotaTeks, setKuotaTeks] = useState(String(awal.kuotaLolos))
  const [galatKuota, setGalatKuota] = useState<string | undefined>(undefined)

  const ahpPreview = useMemo(() => hitungAhpBobot(matriksAhp), [matriksAhp])

  if (status !== 'siap' || kandidat.length === 0) {
    return <Navigate to="/" replace state={{ pesan: T.tanpaData }} />
  }

  const onUbahKuota = (nilai: string) => {
    setKuotaTeks(nilai)
    const angka = Number(nilai)
    if (!Number.isInteger(angka) || angka < 1) {
      setGalatKuota(T.kuotaGalat)
      return
    }
    setGalatKuota(undefined)
    ubahKuota(angka)
  }

  const onUbahSelAhp = (i: number, j: number, nilaiBaru: number) => {
    if (!Number.isFinite(nilaiBaru) || nilaiBaru <= 0) return
    setMatriksAhp((prev) => {
      const next = prev.map((r) => [...r])
      next[i][j] = nilaiBaru
      next[j][i] = 1 / nilaiBaru
      return next
    })
  }

  const bobotPersenTampil = sumberBobot === 'ahp' ? desimalKePersen(ahpPreview.bobotPrioritas) : bobotPersen
  const bobotAktif: BobotKriteria = sumberBobot === 'ahp' ? ahpPreview.bobotPrioritas : persenKeDesimal(bobotPersen)

  const hitungDanLanjut = () => {
    if (galatKuota) return
    const pengaturan: PengaturanSpk = {
      sumberBobot,
      bobotPersen: { ...bobotPersen },
      matriksAhp: matriksAhp.map((r) => [...r]),
      kuotaLolos,
      modelMamdani,
    }
    const hasil = jalankanSpk(kandidat, {
      bobot: bobotAktif,
      matriksAhp: pengaturan.matriksAhp,
      kuotaLolos,
      modelMamdani,
    })
    simpan({
      pengaturan,
      bobotAktif,
      hasil,
      dibuatPada: Date.now(),
    })
    nav('/hasil')
  }

  return (
    <div className="grid gap-6 pt-8">
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{T.title}</h1>
        <p className="mt-2 max-w-3xl text-muted">{T.lead}</p>
      </div>

      <Card className="grid gap-3">
        <h2 className="font-display text-2xl">{T.kuotaJudul}</h2>
        <p className="text-sm text-muted">{T.kuotaHint}</p>
        <div className="max-w-xs">
          <Input
            label={T.kuotaLabel}
            type="number"
            min={1}
            step={1}
            value={kuotaTeks}
            error={galatKuota}
            onChange={(e) => onUbahKuota(e.target.value)}
          />
        </div>
        {!galatKuota && kuotaLolos > kandidat.length && (
          <p className="text-sm text-warn">{T.kuotaLebih}</p>
        )}
      </Card>

      <Card className="grid gap-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl">{T.sumberBobotJudul}</h2>
            <p className="mt-1 text-sm text-muted">{T.sumberBobotHint}</p>
          </div>
          {sumberBobot === 'tetap' && (
            <Button type="button" variant="ghost" onClick={() => setBobotPersen({ ...BOBOT_PERSEN_DEFAULT })}>
              <RotateCcw className="size-4" aria-hidden />{T.resetBobot}
            </Button>
          )}
        </div>

        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">{T.sumberBobotJudul}</legend>
          <label className="flex cursor-pointer items-center gap-3 rounded-md border border-line p-3 text-sm font-medium has-[:checked]:border-accent has-[:checked]:bg-line/20">
            <input
              type="radio"
              name="sumber-bobot"
              checked={sumberBobot === 'tetap'}
              onChange={() => setSumberBobot('tetap')}
              className="size-4 accent-accent"
            />
            {T.pilihanTetap}
          </label>
          <label className="flex cursor-pointer items-center gap-3 rounded-md border border-line p-3 text-sm font-medium has-[:checked]:border-accent has-[:checked]:bg-line/20">
            <input
              type="radio"
              name="sumber-bobot"
              checked={sumberBobot === 'ahp'}
              onChange={() => setSumberBobot('ahp')}
              className="size-4 accent-accent"
            />
            {T.pilihanAhp}
          </label>
        </fieldset>

        <p className="text-sm text-muted">{T.bobotSliderHint}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {KRITERIA.map((kr) => (
            <Slider
              key={kr.kode}
              label={`${kr.kode} · ${kr.namaPendek} (${kr.atribut === 'benefit' ? 'Benefit' : 'Cost'})`}
              value={bobotPersenTampil[kr.kode]}
              min={BOBOT_MIN}
              max={BOBOT_MAKS}
              suffix="%"
              disabled={sumberBobot === 'ahp'}
              onChange={(v) => setBobotPersen((prev) => ubahBobotPersen(prev, kr.kode, v))}
            />
          ))}
        </div>
        <BatangBobot bobot={bobotPersenTampil} />
      </Card>

      <Card className="grid gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl">{T.ahpJudul}</h2>
            <p className="mt-1 text-sm text-muted">{T.ahpHint}</p>
          </div>
          <Button type="button" variant="ghost" onClick={() => setMatriksAhp(MATRIKS_AHP_DEFAULT.map((r) => [...r]))}>
            <RotateCcw className="size-4" aria-hidden />{T.ahpReset}
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-sm">
            <thead>
              <tr className="text-muted">
                <th className="py-2 pr-3 text-left font-medium">Kriteria</th>
                {KODE_KRITERIA.map((k) => (
                  <th key={k} className="px-2 py-2 text-center font-medium">{k} {LABEL_KRITERIA[k]}</th>
                ))}
                <th className="py-2 pl-3 text-right font-medium">Bobot AHP</th>
              </tr>
            </thead>
            <tbody>
              {KODE_KRITERIA.map((rowK, i) => (
                <tr key={rowK} className="border-t border-line">
                  <th scope="row" className="py-2 pr-3 text-left font-semibold">{rowK} {LABEL_KRITERIA[rowK]}</th>
                  {KODE_KRITERIA.map((colK, j) => {
                    const val = matriksAhp[i][j]
                    return (
                      <td key={colK} className="num px-2 py-2 text-center">
                        {i === j ? (
                          <span className="inline-block rounded bg-line/30 px-2.5 py-1 text-muted">1</span>
                        ) : j > i ? (
                          <select
                            aria-label={`Perbandingan ${rowK} terhadap ${colK}`}
                            value={String(SKALA_SAATY.find((s) => Math.abs(s.nilai - val) < 1e-4)?.nilai ?? val)}
                            onChange={(e) => onUbahSelAhp(i, j, Number(e.target.value))}
                            className="h-9 rounded-md border border-control bg-surface px-2 text-sm"
                          >
                            {SKALA_SAATY.map((s) => (
                              <option key={s.label} value={String(s.nilai)}>{s.label}</option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-muted">{formatPecahan(val)}</span>
                        )}
                      </td>
                    )
                  })}
                  <td className="num py-2 pl-3 text-right font-semibold">
                    {(ahpPreview.bobotPrioritas[rowK] * 100).toFixed(2).replace('.', ',')}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-bg/40 p-3 text-sm">
          <div className="num flex flex-wrap gap-x-5 gap-y-1">
            <span>λ<sub>maks</sub> = <strong>{ahpPreview.konsistensi.lambdaMaks.toFixed(4).replace('.', ',')}</strong></span>
            <span>CI = <strong>{ahpPreview.konsistensi.ci.toFixed(4).replace('.', ',')}</strong></span>
            <span>RI = <strong>{ahpPreview.konsistensi.ri.toFixed(2).replace('.', ',')}</strong></span>
            <span>CR = <strong>{ahpPreview.konsistensi.cr.toFixed(4).replace('.', ',')}</strong></span>
          </div>
          <Badge tone={ahpPreview.konsistensi.konsisten ? 'ok' : 'warn'}>
            {ahpPreview.konsistensi.konsisten ? T.ahpKonsisten : `Tidak konsisten (CR = ${ahpPreview.konsistensi.cr.toFixed(4).replace('.', ',')})`}
          </Badge>
        </div>

        {!ahpPreview.konsistensi.konsisten && (
          <div role="alert" className="flex items-start gap-2 rounded-md border border-warn bg-warn/10 p-3 text-sm text-warn">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>{T.ahpTakKonsisten}</p>
          </div>
        )}
      </Card>

      <Card className="grid gap-4">
        <h2 className="font-display text-2xl">{T.konversiJudul}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">Skor</th>
                <th className="py-2 pr-3 font-medium">C1 IPK</th>
                <th className="py-2 pr-3 font-medium">C2 Tes Teknis</th>
                <th className="py-2 pr-3 font-medium">C3 Microteaching</th>
                <th className="py-2 font-medium">C4 Beban SKS</th>
              </tr>
            </thead>
            <tbody>
              {ATURAN_KONVERSI.map((a) => (
                <tr key={a.skor} className="border-t border-line">
                  <td className="num py-2 pr-3 font-semibold">{a.skor}</td>
                  <td className="num py-2 pr-3">{a.ipk}</td>
                  <td className="num py-2 pr-3">{a.tesTeknis}</td>
                  <td className="num py-2 pr-3">{a.microteaching}</td>
                  <td className="num py-2">{a.bebanSks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="grid gap-3">
        <div>
          <h2 className="font-display text-2xl">{T.kurvaJudul}</h2>
          <p className="mt-1 text-sm text-muted">{T.kurvaHint}</p>
        </div>
        <KurvaFuzzyKecil />
      </Card>

      <ModelMamdaniCard />

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link to="/" className="inline-flex h-11 items-center rounded-md border border-line bg-surface px-5 text-sm font-semibold hover:border-accent">
          {T.kembaliBeranda}
        </Link>
        <Button type="button" onClick={hitungDanLanjut} disabled={!!galatKuota}>
          {T.hitungHasil}
        </Button>
      </div>
    </div>
  )
}
