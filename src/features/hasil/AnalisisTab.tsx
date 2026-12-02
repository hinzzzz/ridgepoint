import { useMemo, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Badge, Button, Card, Slider } from '@/components/ui'
import type { HasilTersimpan } from '@/data/hasil'
import { useData } from '@/data/store'
import type { Kandidat } from '@/data/types'
import { KODE_KRITERIA, jalankanSpk, type BobotKriteria } from '@/engine'
import { KRITERIA } from '@/lib/kriteria'
import { S } from '@/lib/strings'
import {
  BOBOT_MAKS,
  BOBOT_MIN,
  desimalKePersen,
  persenKeDesimal,
  ringkasanBobotPersen,
  ubahBobotPersen,
} from '../pengaturan/bobot'
import { bandingkanKonsensus, fmtAngka, ujiSensitivitas } from './logika'

const T = S.hasil.analisis

export function AnalisisTab({
  kandidat,
  tersimpan,
}: {
  kandidat: readonly Kandidat[]
  tersimpan: HasilTersimpan
}) {
  const { modelMamdani } = useData()
  const bobotAwalPersen = useMemo<BobotKriteria>(
    () => desimalKePersen(tersimpan.bobotAktif),
    [tersimpan.bobotAktif],
  )
  const [bobotUji, setBobotUji] = useState<BobotKriteria>(bobotAwalPersen)

  const hasilUji = useMemo(
    () =>
      jalankanSpk(kandidat, {
        bobot: persenKeDesimal(bobotUji),
        matriksAhp: tersimpan.pengaturan.matriksAhp,
        kuotaLolos: tersimpan.hasil.kuotaLolos,
        modelMamdani,
      }),
    [kandidat, bobotUji, tersimpan.pengaturan.matriksAhp, tersimpan.hasil.kuotaLolos, modelMamdani],
  )

  const perubahan = useMemo(
    () => bandingkanKonsensus(tersimpan.hasil.konsensus, hasilUji.konsensus),
    [tersimpan.hasil.konsensus, hasilUji.konsensus],
  )

  const stabilitas = useMemo(
    () =>
      ujiSensitivitas(
        kandidat,
        bobotAwalPersen,
        tersimpan.pengaturan.matriksAhp,
        tersimpan.hasil.kuotaLolos,
        tersimpan.hasil.konsensus,
        10,
        modelMamdani,
      ),
    [kandidat, bobotAwalPersen, tersimpan.pengaturan.matriksAhp, tersimpan.hasil.kuotaLolos, tersimpan.hasil.konsensus, modelMamdani],
  )

  return (
    <div className="grid gap-6">
      <Card className="grid gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl">{T.judul}</h2>
            <p className="mt-1 text-sm text-muted">{T.lead}</p>
          </div>
          <Button type="button" variant="ghost" onClick={() => setBobotUji(bobotAwalPersen)}>
            <RotateCcw className="size-4" aria-hidden />{T.reset}
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {KRITERIA.map((kr) => (
            <Slider
              key={kr.kode}
              label={`${kr.kode} · ${kr.namaPendek}`}
              value={bobotUji[kr.kode]}
              min={BOBOT_MIN}
              max={BOBOT_MAKS}
              suffix="%"
              onChange={(v) => setBobotUji((prev) => ubahBobotPersen(prev, kr.kode, v))}
            />
          ))}
        </div>
        <p className="num text-sm text-muted">{ringkasanBobotPersen(bobotUji)}</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">Peringkat Baru</th>
                <th className="px-2 py-2 text-center font-medium">Awal</th>
                <th className="px-2 py-2 text-center font-medium">Perubahan</th>
                <th className="py-2 pr-3 font-medium">Kode</th>
                <th className="py-2 pr-3 font-medium">Nama Kandidat</th>
                <th className="px-2 py-2 text-right font-medium">Rata-rata #</th>
                <th className="py-2 pl-3 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {hasilUji.konsensus.map((b) => {
                const p = perubahan.get(b.kandidat.id)
                const selisih = p?.selisih ?? 0
                return (
                  <tr key={b.kandidat.id} className="border-t border-line">
                    <td className="num py-2 pr-3 font-bold">#{b.peringkat}</td>
                    <td className="num px-2 py-2 text-center text-muted">#{p?.awal ?? b.peringkat}</td>
                    <td className="num px-2 py-2 text-center">
                      {selisih > 0 ? (
                        <Badge tone="ok">▲ +{selisih}</Badge>
                      ) : selisih < 0 ? (
                        <Badge tone="bad">▼ {selisih}</Badge>
                      ) : (
                        <span className="text-muted">–</span>
                      )}
                    </td>
                    <td className="num py-2 pr-3 font-semibold">{b.kandidat.kode}</td>
                    <td className="py-2 pr-3">{b.kandidat.nama}</td>
                    <td className="num px-2 py-2 text-right">{fmtAngka(b.rataRataPeringkat, 2)}</td>
                    <td className="py-2 pl-3 text-right">
                      <Badge tone={b.status === 'Diterima' ? 'ok' : 'neutral'}>{b.status}</Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl">{T.ringkasanSkenario}</h3>
          <Badge tone={stabilitas.stabil ? 'ok' : 'warn'}>
            {stabilitas.stabil ? T.stabil : T.berubah}
          </Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">Skenario</th>
                {KODE_KRITERIA.map((k) => <th key={k} className="px-2 py-2 text-right font-medium">{k} (%)</th>)}
                <th className="px-3 py-2 font-medium">Urutan Konsensus</th>
                <th className="py-2 pl-3 text-right font-medium">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {stabilitas.skenario.map((s) => (
                <tr key={s.label} className="border-t border-line">
                  <td className="num py-2 pr-3 font-semibold">{s.label}</td>
                  {KODE_KRITERIA.map((k) => <td key={k} className="num px-2 py-2 text-right">{s.bobotPersen[k]}</td>)}
                  <td className="num px-3 py-2">{s.urutanKode.join(' → ')}</td>
                  <td className="py-2 pl-3 text-right">
                    <Badge tone={s.samaDenganAwal ? 'ok' : 'warn'}>
                      {s.samaDenganAwal ? 'Tetap' : 'Berubah'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
