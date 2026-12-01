import type { HasilTersimpan } from '@/data/hasil'
import { KODE_KRITERIA } from '@/engine'
import { APP_NAME } from '@/lib/config'
import { KRITERIA } from '@/lib/kriteria'
import { fmtAngka, fmtSkorFuzzy } from './logika'

export function CetakHasil({ tersimpan }: { tersimpan: HasilTersimpan }) {
  const { pengaturan, bobotAktif, hasil, dibuatPada } = tersimpan
  return (
    <section className="cetak-saja" aria-hidden>
      <h1>{APP_NAME} – Laporan Hasil Seleksi</h1>
      <p>
        Tanggal: {new Date(dibuatPada).toLocaleString('id-ID')} · Kandidat: {hasil.konsensus.length} · Kuota Lolos: {hasil.kuotaLolos} · Sumber Bobot:{' '}
        {pengaturan.sumberBobot === 'ahp' ? 'Prioritas AHP' : 'Tetap / Kustom'}
      </p>

      <h2>Bobot Kriteria Aktif & Uji Konsistensi AHP</h2>
      <table>
        <thead>
          <tr><th>Kode</th><th>Kriteria</th><th>Jenis</th><th>Bobot Aktif</th><th>Bobot AHP</th></tr>
        </thead>
        <tbody>
          {KRITERIA.map((k) => (
            <tr key={k.kode}>
              <td>{k.kode}</td>
              <td>{k.nama}</td>
              <td>{k.atribut === 'benefit' ? 'Benefit' : 'Cost'}</td>
              <td>{fmtAngka(bobotAktif[k.kode], 4)}</td>
              <td>{fmtAngka(hasil.ahp.bobotPrioritas[k.kode], 4)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        AHP CR = {fmtAngka(hasil.ahp.konsistensi.cr, 4)} ({hasil.ahp.konsistensi.konsisten ? 'Konsisten' : 'Tidak Konsisten'})
      </p>

      <h2>Perbandingan Keenam Metode & Peringkat Konsensus</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Kode</th>
            <th>Nama</th>
            <th>SAW</th>
            <th>WP</th>
            <th>AHP</th>
            <th>TOPSIS</th>
            <th>Sugeno</th>
            <th>Mamdani</th>
            <th>Rata-rata #</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {hasil.konsensus.map((b) => (
            <tr key={b.kandidat.id}>
              <td>{b.peringkat}</td>
              <td>{b.kandidat.kode}</td>
              <td>{b.kandidat.nama}</td>
              <td>{fmtAngka(b.metode.saw.nilai, 4)} (#{b.metode.saw.peringkat})</td>
              <td>{fmtAngka(b.metode.wp.nilai, 4)} (#{b.metode.wp.peringkat})</td>
              <td>{fmtAngka(b.metode.ahp.nilai, 4)} (#{b.metode.ahp.peringkat})</td>
              <td>{fmtAngka(b.metode.topsis.nilai, 4)} (#{b.metode.topsis.peringkat})</td>
              <td>{fmtSkorFuzzy(b.metode.sugeno.nilai)} (#{b.metode.sugeno.peringkat})</td>
              <td>{fmtSkorFuzzy(b.metode.mamdani.nilai)} (#{b.metode.mamdani.peringkat})</td>
              <td>{fmtAngka(b.rataRataPeringkat, 2)}</td>
              <td>{b.status}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Data Mentah & Skor Konversi (1–5)</h2>
      <table>
        <thead>
          <tr>
            <th>Kode</th>
            <th>Nama</th>
            {KODE_KRITERIA.map((k) => <th key={k}>{k} (Mentah / Skor)</th>)}
          </tr>
        </thead>
        <tbody>
          {hasil.skorKonversi.map((s) => (
            <tr key={s.kandidat.id}>
              <td>{s.kandidat.kode}</td>
              <td>{s.kandidat.nama}</td>
              <td>{s.kandidat.ipk} ({s.skor.C1})</td>
              <td>{s.kandidat.nilaiTesTeknis} ({s.skor.C2})</td>
              <td>{s.kandidat.nilaiMicroteaching} ({s.skor.C3})</td>
              <td>{s.kandidat.bebanSks} ({s.skor.C4})</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
