# HANDOFF – SPK Asisten Lab (FINAL)

## Tahap yang Selesai

**Tahap 3 dari 3 (FINAL – Selesai)**: Pembangunan antarmuka **Pengaturan** dan **Hasil** (5 tab lengkap), ekspor **CSV**, **Excel 8 sheet**, dan **Cetak / PDF**, penghapusan dependensi peta (`leaflet`, `react-leaflet`, `@types/leaflet`), serta pembersihan akhir istilah lama.

---

## Ringkasan Seluruh Perubahan Tahap 3

### File Baru
- `src/features/pengaturan/bobot.ts` – logika slider bobot 4 kriteria (total 100%, minimum 5% per kriteria), konversi persen ↔ desimal
- `src/features/pengaturan/bobot.test.ts` – uji invarian slider bobot (total 100%, min 5%) dan konversi bobot
- `src/features/pengaturan/KurvaFuzzyKecil.tsx` – grafik SVG kecil kurva keanggotaan fuzzy (`BAIK` dan `BURUK`) untuk `C1`–`C4`
- `src/features/hasil/logika.ts` – deteksi perbedaan urutan metode, perbandingan peringkat konsensus, dan uji sensitivitas bobot (`±10%`)
- `src/features/hasil/logika.test.ts` – uji deteksi perbedaan urutan metode dan sensitivitas bobot
- `src/features/hasil/RingkasanTab.tsx` – peringkat konsensus, status `Diterima` / `Tidak Lolos`, kartu 3 teratas, dan catatan perbedaan urutan antar metode
- `src/features/hasil/PerbandinganTab.tsx` – tabel nilai & peringkat keenam metode + grafik batang klasik (`0–1`) dan fuzzy (`0–100`)
- `src/features/hasil/RincianMetodeTab.tsx` – tabel langkah antara dari engine untuk `SAW`, `WP`, `AHP`, dan `TOPSIS`
- `src/features/hasil/FuzzyTab.tsx` – derajat keanggotaan, 16 aturan fuzzy (`α`, `zr`, `α × zr`), skor Sugeno, serta grafik agregasi & garis centroid Mamdani per kandidat
- `src/features/hasil/AnalisisTab.tsx` – slider sensitivitas bobot (what-if) interaktif + ringkasan uji geser `±10%`
- `src/features/hasil/ekspor.ts` – penyusunan data ekspor CSV (dengan proteksi rumus) dan 8 sheet Excel (`Data`, `Bobot`, `SAW`, `WP`, `AHP`, `TOPSIS`, `Fuzzy`, `Rekap`)
- `src/features/hasil/eksporFile.ts` – unduhan CSV & `.xlsx` via `write-excel-file/browser`
- `src/features/hasil/ekspor.test.ts` – uji alur penuh unggah `SPK_FINAL.xlsx` → `jalankanSpk` → ekspor CSV & verifikasi 8 sheet Excel
- `src/features/hasil/TombolEkspor.tsx` – tombol ekspor CSV, Excel, dan Cetak / simpan PDF
- `src/features/hasil/CetakHasil.tsx` – tata letak cetak/PDF (`.cetak-saja`)

### File Diubah
- `package.json` & `package-lock.json` – menghapus `leaflet`, `react-leaflet`, dan `@types/leaflet`
- `src/data/hasil.tsx` – menyimpan `PengaturanSpk`, `bobotAktif`, dan `HasilSpk`
- `src/lib/strings.ts` – melengkapi seluruh teks UI Pengaturan, 5 tab Hasil, dan Ekspor
- `src/features/pengaturan/Pengaturan.tsx` – halaman Pengaturan lengkap (kuota lolos, pilihan bobot tetap/kustom vs AHP, slider min 5%, editor matriks Saaty AHP + uji CR & peringatan `CR > 0,10`, tabel konversi 1–5, dan kurva fuzzy kecil)
- `src/features/hasil/HalamanHasil.tsx` – kerangka 5 tab Hasil, tombol ubah pengaturan, ekspor, dan cetak
- `src/main.tsx`, `README.md`, `SPEC.md`, `HANDOFF.md` – pembersihan rute dan dokumentasi akhir

---

## Status Verifikasi

- **`npm test` (Vitest)**: **Lulus** (13 file test, 68 test hijau).
  - Termasuk verifikasi alur penuh `SPK_FINAL.xlsx` (`ekspor.test.ts` & `konsensus.test.ts`):
    - `A1` **Rizky Pratama** peringkat `#1` dan berstatus **`Diterima`** (kuota = 1); `A2`–`A5` berstatus **`Tidak Lolos`**.
    - Angka klasik cocok dengan `SPK_FINAL.xlsx` (`SAW`, `WP`, `AHP`, `TOPSIS`).
    - Angka fuzzy cocok dengan tabel uji Tahap 2 (`Sugeno`: `87.84, 74.56, 77.06, 68.53, 60.32`; `Mamdani`: `67.09, 63.01, 58.23, 55.75, 54.03`).
    - Ekspor `.xlsx` menghasilkan 8 sheet sesuai urutan: `Data`, `Bobot`, `SAW`, `WP`, `AHP`, `TOPSIS`, `Fuzzy`, `Rekap`.
- **`npm run kontras`**: **Lulus** (48/48 pasangan warna lolos WCAG AA; blok gelap manual & otomatis identik).
- **`npm run build` (`tsc --noEmit && vite build`)**: **Lulus** (0 error TypeScript, bundel produksi `dist/` terbangun bersih).
- **Pembersihan istilah lama**: Tidak ada sisa `maps`, `tempat`, `kedai`, `harga`, `lat`, `lng`, `tsukamoto`, `ridgepoint`, atau `bisa_di_tempat` pada kode sumber maupun dokumentasi di `src/`, `public/`, `scripts/`, `README.md`, `index.html`, dan `.github/`. (`src/engine/topsis.ts` masih memakai nama properti internal `jarak` untuk jarak Euclidean sesuai API Tahap 2 agar rumus engine tidak disentuh).

---

## Langkah Uji Manual di Peramban Lokal

1. Jalankan `npm install && npm run dev`, lalu buka URL lokal Vite.
2. Di **Beranda**, unggah `SPK_FINAL.xlsx` (atau klik **Pakai data contoh**). Pastikan terbaca **5 kandidat valid** dan **kuota lolos = 1**.
3. Klik **Lanjut ke Pengaturan**:
   - Uji geser slider bobot (pastikan total tetap `100%` dan tiap kriteria minimal `5%`).
   - Uji ubah sel matriks AHP hingga `CR > 0,10` dan pastikan muncul peringatan konsistensi; klik **Reset matriks bawaan** (`CR = 0,0045`).
   - Klik **Hitung & Lihat Hasil**.
4. Di **Hasil**:
   - Tab **Ringkasan**: pastikan `A1 Rizky Pratama` peringkat 1 (`Diterima`) dan catatan perbedaan urutan muncul karena Sugeno menempatkan `A3` di peringkat 2.
   - Tab **Perbandingan**, **Rincian Metode**, **Fuzzy** (cek kurva agregasi & garis centroid Mamdani), dan **Analisis** (geser slider what-if).
   - Klik **Unduh CSV**, **Unduh Excel (.xlsx)** (verifikasi 8 sheet), dan **Cetak / simpan PDF**, serta uji tombol siklus mode terang/gelap.
