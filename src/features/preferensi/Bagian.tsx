import { useEffect, useState, type FormEvent } from 'react'
import { LocateFixed, RotateCcw } from 'lucide-react'
import { Button, Card, Checkbox, Input, RentangGanda, Select, Slider } from '@/components/ui'
import { NAMA_HARI, VARIABEL, type Hari } from '@/engine/types'
import { formatJam, hariDariDate, menitDariDate, parseJam } from '@/engine/time'
import { BOBOT_MAKS, BOBOT_MIN, LABEL_VARIABEL, ringkasanBobot, ubahBobot } from './bobot'
import { BatangBobot } from './CincinBobot'
import { BOBOT_DEFAULT } from '@/engine/rules'
import { formatRp, langkahHarga, parseRp } from './harga'
import { formatKoordinat, parseKoordinat } from './koordinat'
import type { StateLokasi } from './lokasi'
import { JARAK_BAWAAN_KM, JARAK_MAKS_INPUT_KM, jamPulangBawaan, type GalatForm } from './model'
import type { PreferensiForm } from './usePreferensiForm'
import { S } from '@/lib/strings'

const T = S.pref

export function BagianLokasi({ f }: { f: PreferensiForm }) {
  const { lokasi } = f
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [kotor, setKotor] = useState(false)
  const [galat, setGalat] = useState<{ lat?: string; lng?: string }>({})

  // Isi kolom dari lokasi aktif (GPS/peta) selama pengguna tidak sedang mengetik.
  useEffect(() => {
    if (kotor) return
    if (lokasi.lokasi) { setLat(formatKoordinat(lokasi.lokasi.lat)); setLng(formatKoordinat(lokasi.lokasi.lng)) }
    else { setLat(''); setLng('') }
    setGalat({})
  }, [lokasi.lokasi, kotor])

  const terapkan = (e: FormEvent) => {
    e.preventDefault()
    const h = parseKoordinat(lat, lng)
    setGalat({ lat: h.galatLat, lng: h.galatLng })
    if (!h.lokasi) return
    setKotor(false)
    f.pilihLokasi(h.lokasi, 'manual')
  }

  return (
    <Card aria-labelledby="h-lokasi" role="region">
      <h2 id="h-lokasi" className="font-display text-2xl">{T.lokasi.title}</h2>
      <p className="mt-1 text-sm text-muted">{T.lokasi.hint}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="button" variant="secondary" onClick={f.mintaGps} loading={lokasi.gps === 'mencari'}>
          <LocateFixed className="size-4" aria-hidden />{lokasi.gps === 'mencari' ? T.lokasi.gpsMencari : T.lokasi.gps}
        </Button>
        <Button type="button" variant="ghost" onClick={() => { setKotor(false); f.ulangLokasi() }}>
          <RotateCcw className="size-4" aria-hidden />{T.lokasi.ulang}
        </Button>
      </div>
      <div aria-live="polite" className="mt-3 min-h-6 text-sm">
        <StatusLokasi s={lokasi} />
      </div>
      <form onSubmit={terapkan} noValidate className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
        <Input label={T.lokasi.lat} value={lat} inputMode="decimal" autoComplete="off" placeholder="-7.7956" error={galat.lat}
          onChange={(e) => { setLat(e.target.value); setKotor(true) }} />
        <Input label={T.lokasi.lng} value={lng} inputMode="decimal" autoComplete="off" placeholder="110.3695" error={galat.lng}
          onChange={(e) => { setLng(e.target.value); setKotor(true) }} />
        <Button type="submit" variant="secondary" className="sm:mt-[26px]">{T.lokasi.terapkan}</Button>
      </form>
    </Card>
  )
}

function StatusLokasi({ s }: { s: StateLokasi }) {
  if (s.gps === 'gagal' && s.pesanGps) return <p className="text-warn">{s.pesanGps}</p>
  if (s.lokasi && s.sumber) {
    return <p className="num">{formatKoordinat(s.lokasi.lat)}, {formatKoordinat(s.lokasi.lng)} <span className="text-muted">({T.lokasi.sumber[s.sumber]})</span></p>
  }
  if (s.gps === 'mencari') return <p className="text-muted">{T.lokasi.gpsMencari}</p>
  return <p className="text-muted">{T.lokasi.belum}</p>
}

export function BagianWaktu({ f, galat }: { f: PreferensiForm; galat: GalatForm }) {
  const { form, ubah } = f
  const k = parseJam(form.jamKunjungan)
  const p = parseJam(form.jamPulang)
  const besok = k !== null && p !== null && p < k
  const sekarang = () => {
    const d = new Date()
    const jam = formatJam(menitDariDate(d))
    ubah({ hari: hariDariDate(d), jamKunjungan: jam, jamPulang: jamPulangBawaan(jam) })
  }
  return (
    <Card role="region" aria-labelledby="h-waktu">
      <h2 id="h-waktu" className="font-display text-2xl">{T.waktu.title}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Select label={T.waktu.hari} value={form.hari} onChange={(e) => ubah({ hari: Number(e.target.value) as Hari })}>
          {NAMA_HARI.map((n, i) => <option key={n} value={i}>{n}</option>)}
        </Select>
        <Input label={T.waktu.jam} type="time" value={form.jamKunjungan} error={galat.jamKunjungan} onChange={(e) => ubah({ jamKunjungan: e.target.value })} />
        <Input label={T.waktu.pulang} type="time" value={form.jamPulang} error={galat.jamPulang} onChange={(e) => ubah({ jamPulang: e.target.value })} />
      </div>
      {besok && <p className="mt-2 text-sm text-muted">{T.waktu.besok}</p>}
      <Button type="button" variant="ghost" className="mt-2 -ml-3" onClick={sekarang}>{T.waktu.sekarang}</Button>
    </Card>
  )
}

export function BagianHarga({ f }: { f: PreferensiForm }) {
  const { form, ubah, batasHarga } = f
  return (
    <Card role="region" aria-labelledby="h-harga">
      <h2 id="h-harga" className="font-display text-2xl">{T.harga.title}</h2>
      <div className="mt-4">
        <RentangGanda label={T.harga.label} labelMin={T.harga.min} labelMaks={T.harga.maks} batas={{ min: batasHarga.min, maks: batasHarga.maks }}
          value={form.harga} step={langkahHarga(batasHarga)} onChange={(harga) => ubah({ harga })} format={formatRp} parse={parseRp} />
      </div>
    </Card>
  )
}

export function BagianJarak({ f, galat }: { f: PreferensiForm; galat: GalatForm }) {
  const { form, ubah, batasJarakKm } = f
  const [teks, setTeks] = useState(String(form.jarakKm))
  useEffect(() => { setTeks(String(form.jarakKm)) }, [form.jarakKm])
  const komit = (t: string) => {
    setTeks(t)
    const n = Number(t.replace(',', '.'))
    if (t.trim() !== '' && Number.isFinite(n) && n > 0 && n <= JARAK_MAKS_INPUT_KM) ubah({ jarakKm: n })
  }
  const nonaktif = form.jarakSemua
  return (
    <Card role="region" aria-labelledby="h-jarak">
      <h2 id="h-jarak" className="font-display text-2xl">{T.jarak.title}</h2>
      <div className="mt-2">
        <Checkbox label={T.jarak.semua} checked={form.jarakSemua} onChange={(e) => ubah({ jarakSemua: e.target.checked, ...(e.target.checked ? {} : { jarakKm: form.jarakKm > 0 ? form.jarakKm : JARAK_BAWAAN_KM }) })} />
      </div>
      <p id="hint-jarak" className="text-sm text-muted">{T.jarak.hint}</p>
      <div className="mt-3 grid items-end gap-4 sm:grid-cols-[1fr_9rem]">
        <Slider label={T.jarak.slider} value={Math.min(form.jarakKm, batasJarakKm)} min={1} max={batasJarakKm} step={1} suffix=" km" disabled={nonaktif} describedBy="hint-jarak" onChange={(v) => ubah({ jarakKm: v })} />
        <Input label={T.jarak.input} type="number" inputMode="decimal" min={0.1} max={JARAK_MAKS_INPUT_KM} step={0.5} disabled={nonaktif} value={teks} error={nonaktif ? undefined : galat.jarak}
          onChange={(e) => komit(e.target.value)} />
      </div>
    </Card>
  )
}

export function BagianBobot({ f }: { f: PreferensiForm }) {
  const { form, ubah } = f
  return (
    <Card role="region" aria-labelledby="h-bobot">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 id="h-bobot" className="font-display text-2xl">{S.pref.bobot.title}</h2>
        <Button type="button" variant="ghost" onClick={() => ubah({ bobot: { ...BOBOT_DEFAULT } })}><RotateCcw className="size-4" aria-hidden />{S.pref.bobot.reset}</Button>
      </div>
      <p className="text-sm text-muted">{S.pref.bobot.hint}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {VARIABEL.map((k) => (
          <Slider key={k} label={LABEL_VARIABEL[k]} value={form.bobot[k]} min={BOBOT_MIN} max={BOBOT_MAKS} suffix="%" onChange={(v) => ubah({ bobot: ubahBobot(form.bobot, k, v) })} />
        ))}
      </div>
      <div className="mt-5"><BatangBobot bobot={form.bobot} /></div>
      <p className="mt-3 text-sm" aria-live="polite">{ringkasanBobot(form.bobot)}</p>
    </Card>
  )
}
