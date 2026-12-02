# HANDOFF – SPK Asisten Lab

## Pembaruan Model Fuzzy Mamdani (Model 3-Level Editable ala Fuzion)

Selain seluruh fitur Tahap 1–3 sebelumnya (beranda, parser `.xlsx`, Pengaturan bobot/AHP, 5 tab Hasil, ekspor CSV/Excel 8 sheet/PDF, tema terang/gelap), mesin **Fuzzy Mamdani** diperbarui ke model 3-level editable dengan penyimpanan lokal terpisah, **Rule Studio**, **Playground**, pembaruan tab **Fuzzy**, dan ekspor model Mamdani lengkap.

---

## Ringkasan File Baru & Diubah

### File Baru
- `docs/ATURAN_PERUBAHAN.md` – batasan ruang lingkup perubahan Mamdani
- `src/engine/mamdaniModel.ts` – tipe model Mamdani, kurva `left`/`right`/`tri`/`trap` (termasuk perbaikan bahu-kiri `a === b` di `x = 0`), validasi parameter/model, dan 81 rule bawaan (`R1..R81`)
- `src/engine/mamdaniModel.test.ts` – uji kurva & titik batas (termasuk `x = 0`), 81 rule unik, validasi parameter, kondisi netral 50, operator `OR`, dan verifikasi centroid manual
- `src/features/pengaturan/ModelMamdaniCard.tsx` – kartu baru `"Model Fuzzy Mamdani"` pada Pengaturan dengan 3 sub-tab (`Himpunan`, `Rule Studio`, `Playground`)
- `src/features/pengaturan/KurvaMamdaniKecil.tsx` – grafik SVG 3 himpunan per kriteria (`C1`–`C4`) dan 4 himpunan output
- `src/features/pengaturan/ruleStudio.ts` – logika validasi rule, deteksi duplikat operator+kondisi, cakupan `3×3×3×3`, duplikat/hapus/pulihkan, dan pratinjau aktivasi kandidat
- `src/features/pengaturan/RuleStudioTab.tsx` – antarmuka daftar 81 rule dengan pencarian, filter output, paginasi, dialog Tambah/Edit/Hapus, Duplikat, Aktif/Nonaktif, dan peringatan cakupan
- `src/features/pengaturan/ruleStudio.test.ts` – uji validasi rule, deteksi duplikat, hitung cakupan, tambah/edit/duplikat/hapus/pulihkan, dan pratinjau aktivasi
- `src/features/pengaturan/PlaygroundTab.tsx` – simulasi interaktif 4 slider masukan, 12 nilai `μ`, daftar rule aktif, grafik agregasi + centroid, dan heatmap aktivasi seluruh rule tanpa memerlukan data kandidat
- `src/features/hasil/GrafikAgregasiMamdani.tsx` – grafik agregasi SVG berbasis himpunan output model aktif + area agregat + garis centroid

### File Diubah
- `src/engine/fuzzy.ts` & `src/engine/index.ts` – menambahkan `inferensiMamdaniNilai` dan memperbarui `hitungMamdani` memakai model 3-level (`Sugeno` dan `fuzzifikasiKandidat` tidak diubah)
- `src/engine/types.ts` & `src/engine/konsensus.ts` – meneruskan opsi opsional `modelMamdani` ke `hitungMamdani` tanpa mengubah logika konsensus
- `src/engine/fuzzy.test.ts` – memperbarui angka acuan Mamdani `A1..A5` ke nilai model baru
- `src/data/simpanLokal.ts` & `src/data/simpanLokal.test.ts` – menyimpan `ModelMamdani` di kunci baru IndexedDB beserta nomor versi dan fallback otomatis ke model bawaan bila rusak/versi tidak cocok, plus unit test simpan/muat/pulihkan
- `src/data/store.tsx` & `src/data/hasil.tsx` – memuat/menyimpan `modelMamdani` dan meneruskannya ke `PengaturanSpk`
- `src/features/pengaturan/Pengaturan.tsx` – menambahkan satu kartu `ModelMamdaniCard` di bagian paling bawah dan meneruskan `modelMamdani` ke `jalankanSpk`
- `src/features/hasil/HalamanHasil.tsx`, `src/features/hasil/AnalisisTab.tsx`, `src/features/hasil/logika.ts` – meneruskan `modelMamdani` tersimpan ke seluruh pemanggilan `jalankanSpk`
- `src/features/hasil/FuzzyTab.tsx` – memperbarui bagian Mamdani (grafik output model, `Label keluaran`, `Confidence`, peringatan netral, dan kartu `"Rule aktif Mamdani"`); bagian Sugeno & tabel 16 aturan tidak diubah
- `src/features/hasil/ekspor.ts`, `src/features/hasil/CetakHasil.tsx`, `src/features/hasil/ekspor.test.ts` – menambahkan ringkasan himpunan & parameter, daftar rule aktif, dan rincian per kandidat Mamdani di bawah isi lama sheet `"Fuzzy"`, di CSV, dan di tata letak Cetak/PDF tanpa mengubah nama atau urutan 8 sheet Excel
- `src/lib/strings.ts` – menambahkan kunci teks UI baru untuk Pengaturan Model Mamdani, Rule Studio, Playground, dan tab Fuzzy
- `docs/METODE.md` & `HANDOFF.md` – dokumentasi rumus lengkap dan catatan serah terima

---

## Penyimpanan Lokal Baru (`ModelMamdani`)

- **IndexedDB**: `NAMA_DB = 'spk-asisten-lab'`, `NAMA_STORE = 'data'`
- **Kunci baru**: `KUNCI_MODEL_MAMDANI = 'model-mamdani'` (`VERSI_MODEL_MAMDANI = 1`)
- **Kunci lama tidak diubah**: `KUNCI_REKAMAN = 'terakhir'` (`VERSI_REKAMAN = 2`) untuk data kandidat terurai tetap terpisah dan aman.
- Data tidak valid / versi berbeda otomatis fallback ke `MODEL_MAMDANI_DEFAULT`.

---

## Angka Acuan Baru (`A1..A5` – `SPK_FINAL.xlsx` / Data Contoh)

- **Metode klasik & Fuzzy Sugeno**: tetap sama seperti baseline (`Sugeno`: `87.84, 74.56, 77.06, 68.53, 60.32`).
- **Fuzzy Mamdani (model bawaan 3-level, 81 aturan)**:
  - `A1` Rizky Pratama: **`89.74`** (`Sangat Layak`, peringkat `#1`) *(sebelumnya `67.09`)*
  - `A2` Dewi Lestari: **`81.52`** (`Layak`, peringkat `#2`) *(sebelumnya `63.01`)*
  - `A3` Bayu Nugroho: **`73.88`** (`Layak`, peringkat `#3`) *(sebelumnya `58.23`)*
  - `A4` Anisa Putri: **`71.64`** (`Layak`, peringkat `#4`) *(sebelumnya `55.75`)*
  - `A5` Fajar Ramadhan: **`55.01`** (`Dipertimbangkan`, peringkat `#5`) *(sebelumnya `54.03`)*
- **Peringkat Konsensus**: tetap **`A1, A2, A4, A3, A5`** (hanya `A1` berstatus **Diterima** untuk `kuota_lolos = 1`), karena urutan peringkat Mamdani tetap `A1..A5`.

---

## Status Verifikasi

- Pada mesin eksekusi ini, `node`, `npm`, dan `node_modules` tidak terpasang sehingga script `npm test`, `npm run kontras`, dan `npm run build` **belum dijalankan secara lokal**.
- Jalankan perintah berikut pada lingkungan dengan Node.js 22+ untuk verifikasi penuh:

```bash
npm install
npm test
npm run kontras
npm run build
```
