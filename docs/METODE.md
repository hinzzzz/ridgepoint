# Metode Perhitungan – SPK Asisten Lab

Dokumen ini merangkum seluruh metode yang dipakai pada **SPK Asisten Lab** untuk menyeleksi asisten laboratorium komputer.

## 1. Kriteria dan Bobot Tetap

- `C1` Indeks Prestasi Kumulatif (IPK) — Benefit, bobot `0,25`, domain `0 – 4`
- `C2` Nilai Tes Kompetensi Teknis — Benefit, bobot `0,35`, domain `0 – 100`
- `C3` Nilai Microteaching / Komunikasi — Benefit, bobot `0,25`, domain `0 – 100`
- `C4` Jumlah Beban SKS — Cost, bobot `0,15`, domain `0 – 24` (untuk Fuzzy Mamdani dijepit ke `[0, 24]`)

## 2. Metode Klasik (Skor Konversi 1–5) & Fuzzy Sugeno

1. **SAW (Simple Additive Weighting)** — normalisasi rasio terhadap nilai optimum per kriteria lalu penjumlahan terbobot.
2. **WP (Weighted Product)** — perkalian terbobot dengan pangkat positif untuk Benefit dan negatif untuk Cost, lalu dinormalkan menjadi `V_i = S_i / ΣS`.
3. **AHP (Analytical Hierarchy Process)** — menghitung bobot prioritas kriteria dari matriks perbandingan berpasangan skala Saaty beserta uji konsistensi (`CR <= 0,10`), lalu digabung dengan prioritas lokal kandidat.
4. **TOPSIS** — normalisasi vektor, matriks terbobot `Y`, jarak Euclidean `D+`/`D-` terhadap solusi ideal positif/negatif, dan nilai preferensi `V_i = D-_i / (D+_i + D-_i)`.
5. **Fuzzy Sugeno (orde-nol)** — memakai nilai mentah kandidat pada 2 himpunan (`BAIK` dan `BURUK`), 16 aturan kombinasi `AND = min`, bobot konsekuen `z_r` dari jumlah bobot kriteria `BAIK`, dan defuzzifikasi `Σ(α·z_r) / Σα × 100` (netral `50` bila `Σα = 0`).

## 3. Fuzzy Mamdani (Model 3-Level Editable ala Fuzion)

Fuzzy Mamdani menggunakan nilai mentah kandidat (dengan penjepitan nilai masukan ke domain `[min, maks]` masing-masing kriteria).

### Himpunan Keanggotaan Bawaan

- **`C1` IPK `[0, 4]`**:
  - `Rendah`: `left(3.00, 3.40)`
  - `Sedang`: `tri(3.00, 3.40, 3.80)`
  - `Tinggi`: `right(3.40, 3.80)`
- **`C2` Tes Teknis `[0, 100]` & `C3` Microteaching `[0, 100]`**:
  - `Rendah`: `left(55, 70)`
  - `Sedang`: `tri(55, 70, 85)`
  - `Tinggi`: `right(70, 85)`
- **`C4` Beban SKS `[0, 24]`** *(nilai mentah dijepit ke `[0, 24]`)*:
  - `Ringan`: `left(16, 20)`
  - `Sedang`: `tri(16, 20, 24)`
  - `Berat`: `right(20, 23)`
- **Output Kelayakan `[0, 100]`**:
  - `Tidak Layak`: `trap(0, 0, 25, 45)`
  - `Dipertimbangkan`: `tri(30, 50, 70)`
  - `Layak`: `tri(55, 72, 88)`
  - `Sangat Layak`: `right(75, 92)`

### Rumus Fungsi Keanggotaan

- `left(x; a, b)` (`a < b`): `1` jika `x <= a`, `0` jika `x >= b`, selain itu `(b - x) / (b - a)`.
- `right(x; a, b)` (`a < b`): `0` jika `x <= a`, `1` jika `x >= b`, selain itu `(x - a) / (b - a)`.
- `tri(x; a, b, c)` (`a < b < c`): `0` jika `x <= a` atau `x >= c`, `1` jika `x = b`, `(x - a) / (b - a)` untuk `a < x < b`, dan `(c - x) / (c - b)` untuk `b < x < c`.
- `trap(x; a, b, c, d)` (`a <= b <= c < d` dan `a < d`):
  - **Bahu-kiri (`a = b`)**: bernilai `1` untuk semua `x <= c` (termasuk tepat di `x = 0`), turun linier `(d - x) / (d - c)` untuk `c < x < d`, dan `0` untuk `x >= d`.
  - **Trapesium umum (`a < b`)**: `0` jika `x <= a` atau `x >= d`, `1` jika `b <= x <= c`, `(x - a) / (b - a)` untuk `a < x < b`, dan `(d - x) / (d - c)` untuk `c < x < d`.

### Aturan Bawaan (81 Rule)

Model bawaan membangkitkan seluruh `3 × 3 × 3 × 3 = 81` kombinasi (`R1..R81`), seluruhnya aktif dan beroperator `AND`:
- Level numerik: `IPK`/`Tes Teknis`/`Microteaching` (`Rendah = 0`, `Sedang = 0,5`, `Tinggi = 1`); `Beban SKS` (`Berat = 0`, `Sedang = 0,5`, `Ringan = 1`).
- Skor kombinasi rule: `s = 0,25·IPK + 0,35·Teknis + 0,25·Micro + 0,15·SKS`.
- Output rule: `s < 0,30` → `Tidak Layak`; `0,30 <= s < 0,55` → `Dipertimbangkan`; `0,55 <= s < 0,80` → `Layak`; `s >= 0,80` → `Sangat Layak`.

### Inferensi, Defuzzifikasi Centroid, dan Label Keluaran

1. **Fuzzifikasi**: hitung `12` derajat keanggotaan `μ` (`3` himpunan × `4` kriteria).
2. **Evaluasi aturan aktif**: hitung derajat pengaktifan `α` tiap rule aktif (`AND = min`, `OR = max`).
3. **Implikasi & Agregasi**: pada titik diskrit `x = 0, 1, ..., 100` (`101` titik), implikasi `min(α, μ_output(x))` lalu agregasi `μ_agregat(x) = max` atas seluruh rule aktif.
4. **Centroid**:
   `skor = Σ(x · μ_agregat(x)) / Σμ_agregat(x)`
   Bila `Σμ_agregat(x) = 0`, dipakai skor netral `50` dengan penanda `netral = true` dan `confidence = 0`.
5. **Label Keluaran & Confidence**: evaluasi `μ_h(skor)` untuk seluruh himpunan output; `label` adalah himpunan dengan `μ` terbesar di nilai `skor`, dan `confidence` adalah nilai `μ` terbesar tersebut (`0` bila `netral = true`).

## 4. Peringkat Konsensus & Status Kelulusan

Keenam metode (`SAW`, `WP`, `AHP`, `TOPSIS`, `Fuzzy Sugeno`, `Fuzzy Mamdani`) digabung berdasarkan rata-rata peringkat terkecil (tie-break nilai `TOPSIS` tertinggi lalu nama kandidat A–Z). Kandidat dengan peringkat konsensus `<= kuota_lolos` berstatus **Diterima**, sedangkan sisanya berstatus **Tidak Lolos**.
