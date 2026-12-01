import { useState } from 'react'
import { Badge, Card } from '@/components/ui'
import { KODE_KRITERIA, type BarisMatriksKriteria, type HasilSpk } from '@/engine'
import { S } from '@/lib/strings'
import { fmtAngka } from './logika'

type MetodeKlasik = 'saw' | 'wp' | 'ahp' | 'topsis'
const METODE_LIST: readonly { id: MetodeKlasik; label: string }[] = [
  { id: 'saw', label: S.hasil.rincian.saw },
  { id: 'wp', label: S.hasil.rincian.wp },
  { id: 'ahp', label: S.hasil.rincian.ahp },
  { id: 'topsis', label: S.hasil.rincian.topsis },
]

function TabelMatriks({
  judul,
  baris,
  digit = 4,
  ekstraHeader,
  ekstraSel,
  barisBawah,
}: {
  judul: string
  baris: readonly BarisMatriksKriteria[]
  digit?: number
  ekstraHeader?: string
  ekstraSel?: (index: number) => string
  barisBawah?: { label: string; nilai: Record<'C1' | 'C2' | 'C3' | 'C4', number>; ekstra?: string }[]
}) {
  return (
    <Card className="grid gap-3">
      <h3 className="font-display text-xl">{judul}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 pr-3 font-medium">Kode</th>
              <th className="py-2 pr-3 font-medium">Nama Kandidat</th>
              {KODE_KRITERIA.map((k) => (
                <th key={k} className="px-2 py-2 text-right font-medium">{k}</th>
              ))}
              {ekstraHeader && <th className="py-2 pl-3 text-right font-medium">{ekstraHeader}</th>}
            </tr>
          </thead>
          <tbody>
            {baris.map((b, i) => (
              <tr key={b.kandidat.id} className="border-t border-line">
                <td className="num py-2 pr-3 font-semibold">{b.kandidat.kode}</td>
                <td className="py-2 pr-3">{b.kandidat.nama}</td>
                {KODE_KRITERIA.map((k) => (
                  <td key={k} className="num px-2 py-2 text-right">{fmtAngka(b.nilai[k], digit)}</td>
                ))}
                {ekstraSel && <td className="num py-2 pl-3 text-right font-semibold">{ekstraSel(i)}</td>}
              </tr>
            ))}
            {barisBawah?.map((bb) => (
              <tr key={bb.label} className="border-t border-line bg-bg/40 font-semibold">
                <td colSpan={2} className="py-2 pr-3">{bb.label}</td>
                {KODE_KRITERIA.map((k) => (
                  <td key={k} className="num px-2 py-2 text-right">{fmtAngka(bb.nilai[k], digit)}</td>
                ))}
                {ekstraHeader && <td className="num py-2 pl-3 text-right">{bb.ekstra ?? ''}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

function TabelPeringkatKlasik({
  judul,
  hasil,
  labelNilai = 'Nilai Akhir (V)',
}: {
  judul: string
  hasil: readonly { kandidat: { id: number; kode: string; nama: string }; nilai: number; peringkat: number }[]
  labelNilai?: string
}) {
  return (
    <Card className="grid gap-3">
      <h3 className="font-display text-xl">{judul}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 pr-3 font-medium">Peringkat</th>
              <th className="py-2 pr-3 font-medium">Kode</th>
              <th className="py-2 pr-3 font-medium">Nama Kandidat</th>
              <th className="py-2 text-right font-medium">{labelNilai}</th>
            </tr>
          </thead>
          <tbody>
            {hasil.map((h) => (
              <tr key={h.kandidat.id} className="border-t border-line">
                <td className="num py-2 pr-3 font-bold">#{h.peringkat}</td>
                <td className="num py-2 pr-3 font-semibold">{h.kandidat.kode}</td>
                <td className="py-2 pr-3">{h.kandidat.nama}</td>
                <td className="num py-2 text-right font-semibold">{fmtAngka(h.nilai, 6)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export function RincianMetodeTab({ hasil }: { hasil: HasilSpk }) {
  const [metode, setMetode] = useState<MetodeKlasik>('saw')

  const { saw, wp, ahp, topsis } = hasil
  const matriksSkor = hasil.skorKonversi.map((s) => ({ kandidat: s.kandidat, nilai: s.skor }))

  return (
    <div className="grid gap-6">
      <div role="group" aria-label={S.hasil.rincian.pilihMetode} className="flex flex-wrap gap-2">
        {METODE_LIST.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={metode === m.id}
            onClick={() => setMetode(m.id)}
            className={`h-10 rounded-md border px-4 text-sm font-semibold transition-colors ${
              metode === m.id
                ? 'border-primary bg-primary text-on-primary'
                : 'border-line bg-surface text-fg hover:border-accent'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {metode === 'saw' && (
        <div className="grid gap-6">
          <TabelMatriks
            judul="1. Matriks Keputusan (Skor 1–5) & Nilai Optimum"
            baris={matriksSkor}
            digit={0}
            barisBawah={[{ label: 'Nilai Optimum (Max Benefit / Min Cost)', nilai: saw.nilaiOptimum }]}
          />
          <TabelMatriks judul="2. Matriks Ternormalisasi (R)" baris={saw.matriksR} digit={4} />
          <TabelMatriks
            judul="3. Matriks Terbobot (r × W)"
            baris={saw.matriksTerbobot}
            digit={4}
            ekstraHeader="Preferensi (V)"
            ekstraSel={(i) => fmtAngka(KODE_KRITERIA.reduce((s, k) => s + saw.matriksTerbobot[i].nilai[k], 0), 4)}
          />
          <TabelPeringkatKlasik judul="4. Peringkat SAW" hasil={saw.hasil} />
        </div>
      )}

      {metode === 'wp' && (
        <div className="grid gap-6">
          <TabelMatriks
            judul="1. Matriks Keputusan (Skor 1–5) & Pangkat (+Benefit / -Cost)"
            baris={matriksSkor}
            digit={0}
            barisBawah={[{ label: 'Pangkat (w)', nilai: wp.pangkat }]}
          />
          <TabelMatriks
            judul="2. Faktor Pangkat (X^w) & Vektor S"
            baris={wp.faktorPangkat}
            digit={6}
            ekstraHeader="Vektor S"
            ekstraSel={(i) => fmtAngka(wp.vektorS[i].nilaiS, 6)}
          />
          <Card className="text-sm">
            <span className="text-muted">Total Vektor S (ΣS): </span>
            <strong className="num">{fmtAngka(wp.totalS, 6)}</strong>
          </Card>
          <TabelPeringkatKlasik judul="3. Vektor V (S / ΣS) & Peringkat WP" hasil={wp.hasil} />
        </div>
      )}

      {metode === 'ahp' && (
        <div className="grid gap-6">
          <Card className="grid gap-3">
            <h3 className="font-display text-xl">1. Matriks Perbandingan Berpasangan & Bobot Prioritas</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Kriteria</th>
                    {KODE_KRITERIA.map((k) => <th key={k} className="px-2 py-2 text-right font-medium">{k}</th>)}
                    <th className="py-2 pl-3 text-right font-medium">Bobot Prioritas</th>
                  </tr>
                </thead>
                <tbody>
                  {KODE_KRITERIA.map((rk, i) => (
                    <tr key={rk} className="border-t border-line">
                      <th scope="row" className="py-2 pr-3 font-semibold">{rk}</th>
                      {KODE_KRITERIA.map((ck, j) => (
                        <td key={ck} className="num px-2 py-2 text-right">{fmtAngka(ahp.matriksPerbandingan[i][j], 4)}</td>
                      ))}
                      <td className="num py-2 pl-3 text-right font-semibold">{fmtAngka(ahp.bobotPrioritas[rk], 6)}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-line bg-bg/40 font-semibold">
                    <td className="py-2 pr-3">Jumlah Kolom</td>
                    {ahp.jumlahKolom.map((c, j) => <td key={j} className="num px-2 py-2 text-right">{fmtAngka(c, 4)}</td>)}
                    <td className="num py-2 pl-3 text-right">1,000000</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="num flex flex-wrap items-center gap-4 border-t border-line pt-3 text-sm">
              <span>λ<sub>maks</sub> = <strong>{fmtAngka(ahp.konsistensi.lambdaMaks, 6)}</strong></span>
              <span>CI = <strong>{fmtAngka(ahp.konsistensi.ci, 6)}</strong></span>
              <span>RI = <strong>{fmtAngka(ahp.konsistensi.ri, 2)}</strong></span>
              <span>CR = <strong>{fmtAngka(ahp.konsistensi.cr, 6)}</strong></span>
              <Badge tone={ahp.konsistensi.konsisten ? 'ok' : 'warn'}>
                {ahp.konsistensi.konsisten ? 'Konsisten (CR <= 0,10)' : 'Tidak Konsisten (CR > 0,10)'}
              </Badge>
            </div>
          </Card>
          <TabelMatriks judul="2. Prioritas Lokal Alternatif" baris={ahp.prioritasLokal} digit={6} />
          <TabelPeringkatKlasik judul="3. Prioritas Global & Peringkat AHP" hasil={ahp.hasil} labelNilai="Prioritas Global (V)" />
        </div>
      )}

      {metode === 'topsis' && (
        <div className="grid gap-6">
          <TabelMatriks
            judul="1. Matriks Keputusan (Skor 1–5) & Pembagi (√ΣX²)"
            baris={matriksSkor}
            digit={0}
            barisBawah={[{ label: 'Pembagi (√ΣX²)', nilai: topsis.pembagi }]}
          />
          <TabelMatriks judul="2. Matriks Ternormalisasi (R)" baris={topsis.matriksR} digit={6} />
          <TabelMatriks
            judul="3. Matriks Terbobot (Y = R × W) & Solusi Ideal (A+ / A-)"
            baris={topsis.matriksY}
            digit={6}
            barisBawah={[
              { label: 'Solusi Ideal Positif (A+)', nilai: topsis.solusiIdealPositif },
              { label: 'Solusi Ideal Negatif (A-)', nilai: topsis.solusiIdealNegatif },
            ]}
          />
          <Card className="grid gap-3">
            <h3 className="font-display text-xl">4. Deviasi Euclidean ke Solusi Ideal (D+, D-), Nilai Preferensi (V), & Peringkat TOPSIS</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Peringkat</th>
                    <th className="py-2 pr-3 font-medium">Kode</th>
                    <th className="py-2 pr-3 font-medium">Nama Kandidat</th>
                    <th className="px-2 py-2 text-right font-medium">D+</th>
                    <th className="px-2 py-2 text-right font-medium">D-</th>
                    <th className="py-2 pl-3 text-right font-medium">Nilai Preferensi (V)</th>
                  </tr>
                </thead>
                <tbody>
                  {topsis.hasil.map((h) => (
                    <tr key={h.kandidat.id} className="border-t border-line">
                      <td className="num py-2 pr-3 font-bold">#{h.peringkat}</td>
                      <td className="num py-2 pr-3 font-semibold">{h.kandidat.kode}</td>
                      <td className="py-2 pr-3">{h.kandidat.nama}</td>
                      <td className="num px-2 py-2 text-right">{fmtAngka(h.dPlus, 6)}</td>
                      <td className="num px-2 py-2 text-right">{fmtAngka(h.dMin, 6)}</td>
                      <td className="num py-2 pl-3 text-right font-semibold">{fmtAngka(h.nilai, 6)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
