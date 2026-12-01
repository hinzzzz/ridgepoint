import { useDeferredValue, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Badge, Button, Input } from '@/components/ui'
import type { HasilPipeline } from '@/engine/pipeline'
import type { Preferensi } from '@/engine/types'
import { S } from '@/lib/strings'
import { ambilHalaman, formatKm, formatSkor, labelSisa, saringHasil, statusJam, teksHarga, ukuranHalaman, urutkanTabel, type KolomTabel, type UrutTabel } from './logika'

const T = S.hasil.tabel
const KOLOM: { k: KolomTabel; rata?: 'kanan' }[] = [
  { k: 'peringkat' }, { k: 'nama' }, { k: 'skor', rata: 'kanan' }, { k: 'harga', rata: 'kanan' }, { k: 'jarak', rata: 'kanan' }, { k: 'rating', rata: 'kanan' }, { k: 'ulasan', rata: 'kanan' }, { k: 'sisa', rata: 'kanan' },
]

export default function SemuaHasilTab({ pref, hasil, onRincian }: { pref: Preferensi; hasil: HasilPipeline; onRincian: (id: number) => void }) {
  const [q, setQ] = useState('')
  const [urut, setUrut] = useState<UrutTabel>({ kolom: 'peringkat', arah: 'naik' })
  const [hal, setHal] = useState(1)
  const qTunda = useDeferredValue(q)
  const baris = useMemo(() => urutkanTabel(saringHasil(hasil.peringkat, qTunda), urut), [hasil, qTunda, urut])
  const ukuran = ukuranHalaman(baris.length)
  const h = ambilHalaman(baris, hal, ukuran)

  const klikUrut = (k: KolomTabel) => {
    setUrut((u) => (u.kolom === k ? { kolom: k, arah: u.arah === 'naik' ? 'turun' : 'naik' } : { kolom: k, arah: k === 'nama' || k === 'peringkat' || k === 'jarak' || k === 'harga' ? 'naik' : 'turun' }))
    setHal(1)
  }

  return (
    <div className="grid gap-4">
      <div className="max-w-md"><Input label={T.cari} type="search" value={q} onChange={(e) => { setQ(e.target.value); setHal(1) }} /></div>
      <p aria-live="polite" className="num text-sm text-muted">{T.menampilkan} {h.dari}–{h.sampai} {T.dari} {baris.length}</p>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[56rem] border-collapse text-sm">
          <caption className="sr-only">{T.caption}</caption>
          <thead>
            <tr className="border-b border-line text-left">
              {KOLOM.map(({ k, rata }) => {
                const aktif = urut.kolom === k
                return (
                  <th key={k} scope="col" aria-sort={aktif ? (urut.arah === 'naik' ? 'ascending' : 'descending') : 'none'} className={`p-0 font-semibold ${rata ? 'text-right' : ''}`}>
                    <button type="button" onClick={() => klikUrut(k)} title={`${T.urut} ${T.kolom[k]}`} className={`flex min-h-11 w-full items-center gap-1 px-3 hover:bg-line/30 ${rata ? 'justify-end' : ''}`}>
                      {T.kolom[k]}
                      {aktif ? (urut.arah === 'naik' ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden />) : <ArrowUpDown className="size-3.5 text-muted" aria-hidden />}
                    </button>
                  </th>
                )
              })}
              <th scope="col" className="p-3"><span className="sr-only">{T.rincian}</span></th>
            </tr>
          </thead>
          <tbody>
            {h.item.map((t) => {
              const st = statusJam(t, pref)
              return (
                <tr key={t.place.id} className="border-t border-line hover:bg-line/20">
                  <td className="num p-3">{t.peringkat}</td>
                  <th scope="row" className="min-w-48 p-3 text-left font-medium">{t.place.nama}<span className="mt-0.5 block"><Badge tone={st.tone}>{st.teks}</Badge></span></th>
                  <td className="num p-3 text-right font-bold">{formatSkor(t.rincian.skor)}</td>
                  <td className="num p-3 text-right">{teksHarga(t.place)}</td>
                  <td className="num p-3 text-right">{formatKm(t.jarakKm)}</td>
                  <td className="num p-3 text-right">{t.place.rating.toFixed(1).replace('.', ',')}</td>
                  <td className="num p-3 text-right">{t.place.jumlahUlasan}</td>
                  <td className="num p-3 text-right">{labelSisa(t.sisaMenit)}</td>
                  <td className="p-2 text-right"><Button variant="secondary" className="h-10 px-3" onClick={() => onRincian(t.place.id)} aria-label={`${T.rincian}: ${t.place.nama}`}>{T.rincian}</Button></td>
                </tr>
              )
            })}
            {baris.length === 0 && <tr><td colSpan={9} className="p-6 text-center text-muted">{T.kosong}</td></tr>}
          </tbody>
        </table>
      </div>
      {h.jumlahHalaman > 1 && (
        <nav aria-label={T.halaman} className="flex items-center justify-between gap-3">
          <Button variant="secondary" disabled={h.hal <= 1} onClick={() => setHal(h.hal - 1)}><ChevronLeft className="size-4" aria-hidden />{T.sebelumnya}</Button>
          <span className="num text-sm">{T.halaman} {h.hal} / {h.jumlahHalaman}</span>
          <Button variant="secondary" disabled={h.hal >= h.jumlahHalaman} onClick={() => setHal(h.hal + 1)}>{T.berikutnya}<ChevronRight className="size-4" aria-hidden /></Button>
        </nav>
      )}
    </div>
  )
}
