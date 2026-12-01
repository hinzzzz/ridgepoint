import { ExternalLink, X } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import type { TempatBerperingkat } from '@/engine/pipeline'
import { NAMA_HARI, type Preferensi } from '@/engine/types'
import { cn } from '@/lib/cn'
import { S } from '@/lib/strings'
import { alasanSingkat, formatKm, formatSkor, jadwalHari, kontribusiKriteria, linkAman, statusJam, teksHarga } from './logika'

const T = S.hasil

export function KartuHasil({ t, pref, aktif, onPilih }: { t: TempatBerperingkat; pref: Preferensi; aktif: boolean; onPilih: (id: number) => void }) {
  const st = statusJam(t, pref)
  return (
    <li id={`kartu-${t.place.id}`}>
      <button
        type="button" aria-pressed={aktif} onClick={() => onPilih(t.place.id)}
        className={cn('grid w-full gap-1.5 rounded-lg border bg-surface p-3 text-left transition-colors duration-150 hover:border-accent', aktif ? 'border-accent ring-2 ring-accent' : 'border-line')}
      >
        <span className="flex items-start justify-between gap-3">
          <span className="flex min-w-0 items-start gap-2.5">
            <span aria-label={`${T.kartu.peringkat} ${t.peringkat}`} className="num mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-on-primary">{t.peringkat}</span>
            <span className="min-w-0 font-semibold leading-snug">{t.place.nama}</span>
          </span>
          <span className="shrink-0 text-right"><span className="num block text-xl font-bold leading-none">{formatSkor(t.rincian.skor)}</span><span className="text-[11px] text-muted">{T.kartu.skor}</span></span>
        </span>
        <span className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span>{teksHarga(t.place)}</span><span>{formatKm(t.jarakKm)}</span><span>★ {t.place.rating.toFixed(1).replace('.', ',')} ({t.place.jumlahUlasan})</span>
        </span>
        <span><Badge tone={st.tone}>{st.teks}</Badge></span>
        <span className="text-sm">{alasanSingkat(t, pref.bobot)}</span>
      </button>
    </li>
  )
}

export function DetailTempat({ t, pref, onTutup, onRincian }: { t: TempatBerperingkat; pref: Preferensi; onTutup: () => void; onRincian: (id: number) => void }) {
  const link = linkAman(t.place.linkMaps)
  const st = statusJam(t, pref)
  return (
    <section aria-labelledby="detail-judul" className="grid gap-3 rounded-lg border border-accent bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 id="detail-judul" className="font-display text-xl font-semibold leading-snug">{t.peringkat}. {t.place.nama}</h3>
        <button type="button" onClick={onTutup} aria-label={T.detail.tutup} className="grid size-9 shrink-0 place-items-center rounded-md hover:bg-line/40"><X className="size-4" aria-hidden /></button>
      </div>
      <dl className="grid gap-2 text-sm">
        <div><dt className="font-medium text-muted">{T.detail.alamat}</dt><dd>{t.place.alamat || T.detail.tanpaAlamat}</dd></div>
        <div>
          <dt className="font-medium text-muted">{T.detail.jadwal} ({NAMA_HARI[pref.hari]}, {T.detail.hariIni})</dt>
          <dd className="num flex flex-wrap items-center gap-2">{jadwalHari(t.place, pref.hari)} <Badge tone={st.tone}>{st.teks}</Badge></dd>
        </div>
      </dl>
      {link
        ? <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">{T.detail.maps}<ExternalLink className="size-4" aria-hidden /></a>
        : <p className="text-sm text-muted">{T.detail.tanpaMaps}</p>}
      <div>
        <h4 className="mb-2 text-sm font-semibold">{T.detail.rincian}</h4>
        <ul className="grid gap-2">
          {kontribusiKriteria(t.rincian, pref.bobot).map((c) => (
            <li key={c.v} className="grid gap-1 text-sm">
              <span className="flex justify-between"><span>{c.label} <span className="text-muted">({Math.round(c.bobot)}%)</span></span><span className="num font-semibold">{(c.baik * 100).toFixed(0)}%</span></span>
              <span aria-hidden className="h-2 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-[var(--sky-700)]" style={{ width: `${c.baik * 100}%` }} /></span>
            </li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-muted">{T.detail.derajat}</p>
      </div>
      <Button variant="secondary" onClick={() => onRincian(t.place.id)}>{T.detail.lihatHitungan}</Button>
    </section>
  )
}
