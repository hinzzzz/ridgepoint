# SPK Asisten Lab

**Sistem Pendukung Keputusan Seleksi Asisten Laboratorium Komputer** berbasis web. Aplikasi ini membandingkan kandidat menggunakan **SAW**, **WP**, **AHP**, **TOPSIS** (memakai skor konversi 1–5), serta **Fuzzy Sugeno** dan **Fuzzy Mamdani** (memakai nilai mentah), lengkap dengan langkah perhitungannya dan **peringkat konsensus**.

Semua proses berjalan di peramban. Berkas tidak diunggah ke server.

## Fitur

- **Unggah berkas Excel data kandidat (.xlsx)**: mendukung dua format — workbook seperti `SPK_FINAL.xlsx` (membaca sheet `DATA KANDIDAT` Tabel 1 dan `Kuota Lolos`) maupun tabel datar pada sheet `Data` (atau sheet pertama).
- **Validasi per baris**: melaporkan nomor baris, kolom, dan alasan bila ada nilai di luar rentang atau kode ganda; baris bermasalah dilewati dan kandidat valid tetap dipakai. Angka format Indonesia (`3,82`) maupun en-US (`3.82`) diterima.
- **Konfigurasi kriteria terpusat** (`src/lib/kriteria.ts`): empat kriteria tetap beserta bobot dan tabel konversi ke skala 1–5.
- **Data contoh & template resmi**: tersedia tombol **Unduh template** dan **Pakai data contoh** (5 kandidat acuan dengan kuota lolos = 1).
- **Pemulihan data opsional**: hasil penguraian disimpan di IndexedDB peramban atas permintaan pengguna saat memulihkan, dengan tombol **Hapus data tersimpan**.
- **Pengaturan lengkap**: kuota lolos, bobot 4 kriteria (total 100%, minimum 5% per kriteria) atau bobot prioritas dari matriks AHP, editor matriks Saaty dengan uji konsistensi `CR <= 0,10`, tabel konversi 1–5, dan grafik kecil kurva keanggotaan fuzzy.
- **Hasil & Analisis**: tab Ringkasan, Perbandingan (tabel + grafik batang), Rincian Metode (SAW, WP, AHP, TOPSIS), Fuzzy (derajat keanggotaan, 16 aturan, Sugeno, grafik agregasi + centroid Mamdani), dan Analisis sensitivitas bobot (what-if).
- **Ekspor lengkap**: CSV, Excel (`.xlsx` dengan 8 sheet: `Data`, `Bobot`, `SAW`, `WP`, `AHP`, `TOPSIS`, `Fuzzy`, `Rekap`), dan cetak / simpan PDF.
- **Mode gelap & aksesibilitas**: mengikuti sistem dengan tombol manual (sistem, terang, gelap) dan audit kontras WCAG (`npm run kontras`).

## Menjalankan

Membutuhkan Node.js 22+.

```bash
npm install
npm run dev          # pengembangan, http://localhost:5173
npm test             # tes unit (Vitest)
npm run kontras      # audit kontras WCAG token warna
npm run build        # tsc --noEmit dan build produksi ke dist/
npm run preview      # pratinjau hasil build
npm run buat:contoh  # buat ulang public/contoh-data.xlsx
```

## Kriteria dan Bobot Tetap

| Kode | Kriteria | Jenis | Bobot | Rentang Nilai Mentah |
|:--|:--|:--|--:|--:|
| `C1` | IPK | Benefit | 0,25 | 0 – 4 |
| `C2` | Nilai Tes Teknis | Benefit | 0,35 | 0 – 100 |
| `C3` | Nilai Microteaching | Benefit | 0,25 | 0 – 100 |
| `C4` | Jumlah Beban SKS | Cost | 0,15 | bilangan bulat >= 0 |

### Konversi ke Skor 1–5 (SAW, WP, AHP, TOPSIS)

| Skor | C1 IPK | C2 Tes Teknis | C3 Microteaching | C4 Beban SKS |
|--:|--:|--:|--:|--:|
| **5** | >= 3,75 | 86 – 100 | 86 – 100 | <= 16 |
| **4** | 3,50 – 3,74 | 76 – 85 | 76 – 85 | 17 – 18 |
| **3** | 3,25 – 3,49 | 66 – 75 | 66 – 75 | 19 – 20 |
| **2** | 3,00 – 3,24 | 56 – 65 | 56 – 65 | 21 – 22 |
| **1** | < 3,00 | <= 55 | <= 55 | >= 23 |

## Format Berkas Excel (`.xlsx`)

1. **Format Workbook (`SPK_FINAL.xlsx`)**:
   - Mencari sheet `DATA KANDIDAT` (abaikan huruf besar/kecil, spasi, garis bawah).
   - Mencari baris header yang memuat `Kode Alternatif` dan `Nama Kandidat`, lalu membaca baris kandidat di bawahnya sampai baris kosong.
   - Mengambil nilai `Kuota Lolos` bila tersedia (bawaan = `1`).
2. **Format Tabel Datar (Template)**:
   - Memakai sheet `Data` bila ada, atau sheet pertama.
   - Kolom wajib: `kode`, `nama`, `ipk`, `nilai_tes_teknis`, `nilai_microteaching`, `beban_sks`.
   - Kolom opsional: `kuota_lolos` (bawaan = `1`).

Batas ukuran berkas 10 MB; format selain `.xlsx` (termasuk `.xls` dan CSV) ditolak. Pustaka Excel yang dipakai hanya `read-excel-file` dan `write-excel-file`.

## Struktur Proyek

```text
src/
  data/            Parser .xlsx (workbook & datar), validasi, template, contoh, store, IndexedDB
  engine/          Mesin hitung SPK (diperbarui pada Tahap 2)
  features/
    beranda/       HeroBeranda, Dropzone unggah berkas, pemulihan data tersimpan
    pengaturan/    Kuota lolos, slider bobot (min 5%), pilihan bobot, editor matriks AHP, kurva fuzzy
    hasil/         Tab Ringkasan, Perbandingan, Rincian Metode, Fuzzy, Analisis, dan ekspor CSV/XLSX/PDF
  components/      UI dasar (ui/), kerangka halaman (AppShell, TidakDitemukan, ErrorBoundary)
  lib/             config.ts, strings.ts, kriteria.ts, tema.ts, kontras.ts
  styles/index.css Token warna terang/gelap dan cetak
scripts/           buat-contoh.ts, kontras.ts
docs/METODE.md     Ringkasan metode perhitungan
.github/workflows/deploy.yml
```

## Deploy ke GitHub Pages

1. Dorong proyek ke repositori GitHub (cabang `main`).
2. Di repositori: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Setiap push ke `main` menjalankan `.github/workflows/deploy.yml`: `npm ci`, `npm test`, `npm run kontras`, `npm run build`, lalu unggah `dist/`.
4. Aplikasi memakai `HashRouter` dan `base: './'`.

## Privasi

- Semua proses berjalan di peramban. Berkas tidak diunggah ke server.
- Tema disimpan di `localStorage` (`spk-asisten-lab:tema`). Data kandidat hasil penguraian disimpan secara lokal di IndexedDB (`spk-asisten-lab`) dan dapat dihapus kapan saja lewat tombol **Hapus data tersimpan**.
