import type { HasilTersimpan } from '@/data/hasil'
import { APP_NAME } from '@/lib/config'
import { S } from '@/lib/strings'
import { BATAS_CETAK, susunEkspor } from './ekspor'
import { formatKm, labelSisa, teksHarga } from './logika'

const T = S.ekspor

/** Isi khusus cetak/PDF: hanya tampil saat mencetak (lihat .cetak-saja di index.css). Dirender hanya ketika perlu. */
export function CetakHasil({ tersimpan, jumlahData }: { tersimpan: HasilTersimpan; jumlahData: number }) {
  const { pref, hasil, dibuatPada } = tersimpan
  const tabel = susunEkspor(pref, hasil, jumlahData, dibuatPada)
  const baris = hasil.peringkat.slice(0, BATAS_CETAK)
  return (
    <section className="cetak-saja" aria-hidden>
      <h1>{APP_NAME} – {T.cetakJudul}</h1>
      <p>{new Date(dibuatPada).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}</p>
      <h2>{T.preferensi}</h2>
      <table className="cetak-pref">
        <tbody>{tabel.preferensi.filter(([k]) => k !== 'Aplikasi').map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{String(v)}</td></tr>)}</tbody>
      </table>
      <h2>{T.cetakJudul}</h2>
      <table className="cetak-hasil">
        <thead><tr>{[T.kolom.peringkat, T.kolom.nama, T.kolom.skor, T.kolom.harga, T.kolom.jarak, T.kolom.rating, T.kolom.sisa].map((k) => <th key={k} scope="col">{k}</th>)}</tr></thead>
        <tbody>
          {baris.map((t) => (
            <tr key={t.place.id}>
              <td>{t.peringkat}</td><td>{t.place.nama}</td><td>{t.rincian.skor.toFixed(1).replace('.', ',')}</td>
              <td>{teksHarga(t.place)}</td><td>{formatKm(t.jarakKm)}</td><td>{t.place.rating.toFixed(1).replace('.', ',')}</td><td>{labelSisa(t.sisaMenit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{hasil.peringkat.length > BATAS_CETAK ? `${BATAS_CETAK} ${T.cetakBatas} ${hasil.peringkat.length}. ` : ''}{T.cetakCatatan}</p>
    </section>
  )
}
