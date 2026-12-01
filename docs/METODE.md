# Metode Perhitungan – SPK Asisten Lab

Dokumen ini merangkum metode yang dipakai pada **SPK Asisten Lab** untuk menyeleksi asisten laboratorium komputer. Rincian rumus lengkap per metode akan dilengkapi pada Tahap 2 bersamaan dengan penggantian mesin hitung di `src/engine/`.

## Kriteria dan Bobot Tetap

- `C1` Indeks Prestasi Kumulatif (IPK) — Benefit, bobot `0,25`
- `C2` Nilai Tes Kompetensi Teknis — Benefit, bobot `0,35`
- `C3` Nilai Microteaching / Komunikasi — Benefit, bobot `0,25`
- `C4` Jumlah Beban SKS — Cost, bobot `0,15`

## Metode

1. **SAW (Simple Additive Weighting)** — menggunakan skor konversi 1–5.
2. **WP (Weighted Product)** — menggunakan skor konversi 1–5.
3. **AHP (Analytical Hierarchy Process)** — menggunakan matriks perbandingan berpasangan skala Saaty dan skor konversi 1–5.
4. **TOPSIS** — menggunakan skor konversi 1–5 dan kedekatan relatif terhadap solusi ideal positif/negatif.
5. **Fuzzy Sugeno** — menggunakan nilai mentah kandidat.
6. **Fuzzy Mamdani** — menggunakan nilai mentah kandidat.
7. **Peringkat Konsensus & Status Kelulusan** — menggabungkan peringkat metode dan menetapkan status **Diterima** untuk peringkat teratas sejumlah `kuota_lolos`, serta **Tidak Lolos** untuk kandidat lainnya.
