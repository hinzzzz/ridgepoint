# SPEC – SPK Asisten Lab

**Sistem Pendukung Keputusan Seleksi Asisten Laboratorium Komputer**

- Nama aplikasi: konstanta `APP_NAME` (`"SPK Asisten Lab"`) di `src/lib/config.ts`.
- Semua teks UI (Bahasa Indonesia): `src/lib/strings.ts`.
- Konfigurasi kriteria, bobot, dan tabel konversi tunggal: `src/lib/kriteria.ts`.

## 1. Kontrak Data (`.xlsx`)

Pustaka pembaca dan penulis: `read-excel-file` dan `write-excel-file` (dilarang memakai paket npm `xlsx`). Batas ukuran berkas: 10 MB.

### Kolom wajib
- `kode`: teks non-kosong unik per kandidat (mis. `A1..An`).
- `nama`: teks non-kosong nama kandidat.
- `ipk`: angka desimal rentang `0` sampai `4`.
- `nilai_tes_teknis`: angka rentang `0` sampai `100`.
- `nilai_microteaching`: angka rentang `0` sampai `100`.
- `beban_sks`: bilangan bulat `>= 0`.

### Kolom/nilai opsional
- `kuota_lolos`: bilangan bulat `>= 1` (bawaan `1`).

### Dua bentuk berkas yang didukung parser
1. **Format workbook (`SPK_FINAL.xlsx`)**:
   - Cari sheet `"DATA KANDIDAT"` (abaikan huruf besar/kecil, spasi, dan garis bawah). Jangan pernah membaca sheet pertama (`DESKRIPSI`) sebagai data bila sheet `DATA KANDIDAT` ada.
   - Cari baris header yang memuat `"Kode Alternatif"` dan `"Nama Kandidat"` (tanpa hardkode alamat sel).
   - Baca baris kandidat di bawah header sampai baris kosong.
   - Ambil `"Kuota Lolos"` dari sheet bila tersedia (bawaan `1`).
2. **Tabel datar (template baru)**:
   - Pakai sheet `"Data"` bila ada, jika tidak pakai sheet pertama.
   - Urutan kolom bebas, header tidak peka huruf besar/kecil, spasi, atau garis bawah.

Jika sheet atau kolom wajib tidak ditemukan, kembalikan galat fatal berbahasa Indonesia yang menyebut nama sheet yang dicari, kolom yang dicari/hilang, dan daftar sheet yang tersedia.

### Validasi baris
- Mendukung angka format Indonesia (`3,82`) dan en-US (`3.82`).
- Memeriksa nilai kosong, format angka salah, rentang nilai (`ipk` 0–4, `nilai_tes_teknis` 0–100, `nilai_microteaching` 0–100, `beban_sks` bilangan bulat >= 0), serta `kode` ganda.
- Baris bermasalah dilewati dengan laporan `(baris, kolom, alasan)`; kandidat valid lainnya tetap dipakai.

## 2. Kriteria, Bobot, dan Konversi Skor 1–5

| Kode | Kriteria | Jenis | Bobot | Skor 5 | Skor 4 | Skor 3 | Skor 2 | Skor 1 |
|:--|:--|:--|--:|--:|--:|--:|--:|--:|
| `C1` | IPK | Benefit | 0,25 | >= 3,75 | 3,50–3,74 | 3,25–3,49 | 3,00–3,24 | < 3,00 |
| `C2` | Tes Teknis | Benefit | 0,35 | 86–100 | 76–85 | 66–75 | 56–65 | <= 55 |
| `C3` | Microteaching | Benefit | 0,25 | 86–100 | 76–85 | 66–75 | 56–65 | <= 55 |
| `C4` | Beban SKS | Cost | 0,15 | <= 16 | 17–18 | 19–20 | 21–22 | >= 23 |

### Data contoh bawaan (kuota lolos = 1)
- `A1` Rizky Pratama: IPK `3.82`, Tes Teknis `88`, Microteaching `80`, Beban SKS `18`
- `A2` Dewi Lestari: IPK `3.68`, Tes Teknis `79`, Microteaching `90`, Beban SKS `20`
- `A3` Bayu Nugroho: IPK `3.45`, Tes Teknis `92`, Microteaching `72`, Beban SKS `16`
- `A4` Anisa Putri: IPK `3.91`, Tes Teknis `70`, Microteaching `85`, Beban SKS `22`
- `A5` Fajar Ramadhan: IPK `3.30`, Tes Teknis `83`, Microteaching `68`, Beban SKS `18`

## 3. Metode Perhitungan (Tahap 2) & Tampilan Hasil (Tahap 3)

- **SAW, WP, AHP, TOPSIS**: dihitung dari skor konversi 1–5.
- **Fuzzy Sugeno & Fuzzy Mamdani**: dihitung dari nilai mentah kandidat.
- **Peringkat konsensus**: menggabungkan hasil metode; kandidat dengan peringkat <= `kuota_lolos` berstatus **Diterima**, selainnya **Tidak Lolos**.

## 4. Status Implementasi (3 Tahap Selesai)

1. **Tahap 1 (selesai)**: teks & branding baru, komponen beranda/layout (`HeroBeranda`, `AppShell`, `TidakDitemukan`, `ErrorBoundary`), `src/lib/kriteria.ts`, lapisan data (`src/data/*`), template, dan contoh 5 kandidat.
2. **Tahap 2 (selesai)**: seluruh `src/engine/` diganti dengan implementasi murni SAW, WP, AHP, TOPSIS, Fuzzy Sugeno, Fuzzy Mamdani, konsensus, dan unit test terhadap data acuan `SPK_FINAL.xlsx`.
3. **Tahap 3 (selesai)**: antarmuka lengkap Pengaturan (slider bobot min 5%, pilihan bobot tetap/AHP, editor matriks AHP + uji CR, tabel konversi, kurva keanggotaan fuzzy), Hasil 5 tab (Ringkasan, Perbandingan, Rincian Metode, Fuzzy, Analisis sensitivitas), dan ekspor CSV, Excel 8 sheet (`Data`, `Bobot`, `SAW`, `WP`, `AHP`, `TOPSIS`, `Fuzzy`, `Rekap`), serta cetak/PDF.
