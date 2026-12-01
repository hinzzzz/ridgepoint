# Ridgepoint

Aplikasi web untuk merekomendasikan tempat (kedai, warung, dan sejenisnya) berdasarkan preferensimu, memakai **Fuzzy Tsukamoto**. Unggah data tempat dalam Excel, atur lokasi, waktu, harga, jarak, dan bobot, lalu baca peringkat lengkap dengan perhitungan yang bisa ditelusuri langkah demi langkah.

Semua proses berjalan **di peramban**. Berkas Excel tidak diunggah ke server mana pun.

## Fitur

- **Unggah data .xlsx** dengan laporan baris bermasalah (nomor baris, kolom, alasan); baris buruk dilewati, sisanya tetap dipakai. Angka format Indonesia (`25.000`, `4,7`) maupun en-US (`25,000`, `4.7`) dibaca.
- **Preferensi**: lokasi (GPS, klik peta, atau koordinat manual), hari dan jam kunjungan, jam pulang, rentang harga, jarak maksimum, empat bobot (total 100, minimum 10) dengan pratinjau jumlah tempat yang lolos.
- **Hasil**: peringkat, peta, perbandingan tiga teratas, tabel semua hasil (cari dan urut), rincian perhitungan fuzzy per tempat, analisis (kontribusi kriteria, sebaran skor, sensitivitas bobot).
- **Ekspor**: CSV, Excel (.xlsx), dan cetak/simpan PDF. Berkas ekspor memuat preferensi yang dipakai serta skor dan derajat tiap kriteria.
- **Mode gelap**: mengikuti pengaturan sistem, dengan tombol manual (sistem, terang, gelap) yang tersimpan.
- **Aksesibilitas**: navigasi keyboard, landmark, label ARIA, `prefers-reduced-motion`, dan kontras warna yang dihitung skrip (`npm run kontras`).
- **Pemulihan data opsional**: data yang sudah diurai bisa disimpan di IndexedDB peramban agar refresh tidak meminta unggah ulang. Pemulihan hanya atas klik pengguna, dan ada tombol **Hapus data tersimpan**.

## Menjalankan

Butuh Node.js 22.

```bash
npm install
npm run dev        # pengembangan, http://localhost:5173
npm test           # tes (Vitest)
npm run kontras    # hitung kontras WCAG token warna
npm run build      # tsc --noEmit lalu build produksi ke dist/
npm run preview    # coba hasil build
npm run buat:contoh  # buat ulang public/contoh-data.xlsx
```

Coba cepat: di Beranda klik **Pakai data contoh** (40 tempat fiktif), lanjut ke Preferensi, **Cari Rekomendasi**.

## Format Excel

Lembar bernama `Data` dipakai bila ada, jika tidak lembar pertama. Satu baris = satu tempat. Nama kolom tidak peka huruf besar/kecil dan urutan kolom bebas. Template resmi: tombol **Unduh template** di Beranda.

| Kolom | Isi |
|:--|:--|
| `nama_maps` | Nama tempat (wajib) |
| `harga_min`, `harga_max` | Kisaran harga per orang, Rupiah |
| `rating` | 0 sampai 5 |
| `jumlah_ulasan` | Bilangan bulat |
| `lat`, `lng` | Koordinat desimal |
| `bisa_di_tempat` | `Ya` atau `Tidak` |
| `buka_24_jam` | `Ya` atau `Tidak` (bila Ya, kolom jam diabaikan) |
| `senin_buka`, `senin_tutup` … `minggu_buka`, `minggu_tutup` | `HH:MM` (24 jam) atau `-` bila tutup seharian |
| `alamat`, `link_maps` | Teks, boleh kosong (tautan hanya http/https yang dipakai) |

Jam melewati tengah malam: buka `18:00`, tutup `02:00` dibaca tutup pukul 02:00 hari berikutnya. Tutup `00:00` dibaca akhir hari. Batas ukuran berkas 10 MB; format selain `.xlsx` (termasuk `.xls` dan CSV) ditolak dengan pesan yang jelas.

## Metode singkat

Empat kriteria (harga, jarak, sisa jam buka, popularitas) dinilai BAIK atau BURUK lewat fungsi keanggotaan linier, digabung oleh **16 aturan** (semua kombinasi), AND = minimum. Konsekuen aturan TINGGI bila jumlah bobot variabel berstatus BAIK ≥ 50, selain itu RENDAH. TINGGI memberi z = α, RENDAH memberi z = 1 − α, dan skor = Σ(α·z) / Σ(α) × 100.

Contoh satu tempat (harga Rp25.000 tengah, jarak 1,2 km, sisa 90 menit, rating 4,3, 220 ulasan, rentang harga Rp10.000–50.000, jarak maks 5 km, bobot bawaan):

| Variabel | BAIK | BURUK |
|:--|--:|--:|
| Harga | 0,6250 | 0,3750 |
| Jarak | 0,7600 | 0,2400 |
| Jam | 0,5000 | 0,5000 |
| Popularitas | 0,3000 | 0,3200 |

Σα = 4,4000 dan Σα·z = 2,0896, sehingga z\* = 0,4749 dan **skor = 47,49**. Tabel 16 aturan lengkap dan seluruh rumus ada di [`docs/METODE.md`](docs/METODE.md).

**Keterbatasan metode (jujur):** pada rumus sesuai spesifikasi, tempat yang unggul di semua kriteria belum tentu berskor lebih tinggi. Ini sifat metode, bukan galat tampilan; rinciannya di `docs/METODE.md` bagian 7.

## Struktur proyek

```
src/
  engine/          Mesin fuzzy (TypeScript murni, tanpa React): geo, time, membership, rules, tsukamoto, filters, pipeline
  data/            Baca/validasi Excel, template, contoh, store (Context), penyimpanan IndexedDB
  features/
    beranda/       Unggah data, hero, pemulihan data tersimpan
    preferensi/    Form lokasi/waktu/harga/jarak/bobot, peta pemilihan
    hasil/         Tab hasil, peta, grafik SVG, ekspor (CSV/XLSX/cetak)
  components/      UI dasar (ui/), kerangka halaman, ErrorBoundary
  lib/             strings.ts (semua teks UI), config, tema, kontras WCAG
  styles/index.css Token warna terang/gelap, peta, cetak
scripts/           buat-contoh.ts (data contoh), kontras.ts (audit kontras)
docs/METODE.md     Penjelasan metode untuk laporan
.github/workflows/deploy.yml
SPEC.md DESIGN.md PROGRESS.md
```

## Deploy ke GitHub Pages

1. Dorong proyek ke repositori GitHub (cabang `main`).
2. Di repositori: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Langkah ini wajib; tanpanya workflow tidak bisa menerbitkan situs.
3. Setiap push ke `main` menjalankan `.github/workflows/deploy.yml`: Node 22, `npm ci`, `npm test`, `npm run kontras`, `npm run build`, lalu unggah `dist/` dan terbitkan.
4. Alamat situs muncul di ringkasan job `deploy` (biasanya `https://<pengguna>.github.io/<repo>/`).

Aplikasi memakai `HashRouter` dan `base: './'`, jadi jalan di sub-path GitHub Pages tanpa pengaturan tambahan dan refresh di halaman mana pun tidak menghasilkan 404 dari server.

## Privasi dan data

- Berkas Excel dibaca di peramban dan tidak dikirim ke mana pun.
- Preferensi dan pilihan tema disimpan di `localStorage`. Data tempat yang sudah diurai (opsional) disimpan di IndexedDB; hapus lewat tombol **Hapus data tersimpan** di Beranda atau lewat pengaturan situs peramban.
- Peta memakai tile OpenStreetMap, sehingga peramban meminta gambar peta ke server OSM.

## Lisensi data peta

Peta © kontributor OpenStreetMap.
