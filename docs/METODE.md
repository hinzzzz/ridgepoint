# Metode: Fuzzy Tsukamoto pada Ridgepoint

Dokumen ini menjelaskan cara Ridgepoint menghitung skor rekomendasi, cukup rinci untuk dipakai sebagai bahan laporan. Semua angka contoh di bawah dihasilkan oleh mesin aplikasi (`src/engine`), bukan dihitung ulang dengan tangan terpisah.

## 1. Gambaran alur

1. **Masukan**: data tempat (Excel) dan preferensi pengguna (lokasi, hari dan jam kunjungan, jam pulang, rentang harga, jarak maksimum, empat bobot).
2. **Filter keras** membuang tempat yang tidak mungkin dipakai.
3. **Fuzzifikasi**: empat nilai mentah (harga, jarak, sisa jam buka, popularitas) diubah menjadi derajat keanggotaan himpunan BAIK dan BURUK.
4. **Inferensi**: 16 aturan (semua kombinasi BAIK/BURUK dari empat variabel), operator AND = minimum.
5. **Defuzzifikasi** rata-rata terbobot Tsukamoto menghasilkan z\*, ditampilkan sebagai skor 0 sampai 100.
6. **Pengurutan**: skor menurun; seri diselesaikan dengan jarak terdekat, lalu nama (A sampai Z), lalu nomor baris.

## 2. Filter keras

Sebuah tempat hanya diproses bila semuanya terpenuhi:

- `bisa_di_tempat` = Ya;
- koordinat valid;
- `harga_min` tempat kurang dari atau sama dengan harga maksimum pengguna;
- jarak (rumus Haversine) kurang dari atau sama dengan jarak maksimum, bila jarak maksimum lebih dari 0;
- tempat buka pada hari dan jam kunjungan. Tempat 24 jam selalu lolos. Jam yang melewati tengah malam ditangani (buka 18:00, tutup 02:00 berarti tutup pukul 02:00 hari berikutnya; tutup "00:00" dibaca akhir hari; interval hari sebelumnya yang masih berlangsung ikut dihitung).

## 3. Fungsi keanggotaan

Semua fungsi berbentuk bahu linier. Notasi: naik(x; a, b) bernilai 0 di x ≤ a, 1 di x ≥ b, dan linier di antaranya; turun(x; a, b) kebalikannya.

| Variabel | BAIK | BURUK | Catatan |
|:--|:--|:--|:--|
| Harga | MURAH = turun(harga; harga_min_pengguna, harga_maks_pengguna) | MAHAL = 1 − MURAH | Harga tempat yang dinilai = titik tengah (harga_min + harga_max) / 2 (keputusan implementasi). |
| Jarak | DEKAT = turun(jarak; 0, jarak_maks) | JAUH = 1 − DEKAT | Bila jarak maks = 0, dipakai jarak terjauh antar kandidat. Bila itu juga 0, DEKAT = 1. |
| Jam | CUKUP = naik(sisa; 60, 120) | TERBATAS = 1 − CUKUP | sisa = jam tutup − jam pulang, dalam menit. Tempat 24 jam: 1440. |
| Popularitas | min(rating BAGUS, ulasan BANYAK) | max(rating BURUK, ulasan SEDIKIT) | rating BAGUS = naik(r; 3,5, 4,5); rating BURUK = turun(r; 3,0, 4,0); ulasan BANYAK = naik(n; 100, 500); ulasan SEDIKIT = turun(n; 50, 300). |

## 4. Rule base (16 aturan)

Tiap aturan adalah satu kombinasi status (BAIK atau BURUK) untuk harga, jarak, jam, dan popularitas. Aturan 1 = semua BAIK, aturan 16 = semua BURUK (urutan kolom: harga, jarak, jam, popularitas).

**Konsekuen** ditentukan dari bobot pengguna (dinormalkan ke total 100): jumlahkan bobot variabel yang berstatus BAIK pada aturan itu. Bila jumlah ≥ 50, konsekuen **TINGGI**; selain itu **RENDAH**. Dengan bobot bawaan 35/30/20/15, misalnya aturan 7 (harga BAIK, jarak BURUK, jam BURUK, popularitas BAIK) berjumlah 35 + 15 = 50, sehingga TINGGI.

**Konsekuen monoton** (inti Tsukamoto): TINGGI memakai μ(z) = z, RENDAH memakai μ(z) = 1 − z. Untuk setiap aturan dengan kekuatan penyalaan α:

- TINGGI: z = α
- RENDAH: z = 1 − α

## 5. Defuzzifikasi

z\* = Σ(αᵢ · zᵢ) / Σ(αᵢ), dan skor = z\* × 100. Bila Σα = 0, dipakai skor netral 0,5 (pengaman; dengan fungsi keanggotaan di atas hal ini tidak muncul pada masukan nyata).

## 6. Contoh hitung satu tempat

**Preferensi**: harga Rp10.000 sampai Rp50.000; jarak maksimum 5 km; bobot 35/30/20/15 (harga/jarak/jam/popularitas); sisa waktu buka setelah jam pulang 90 menit.

**Tempat contoh**: harga Rp15.000 sampai Rp35.000 (titik tengah Rp25.000), jarak 1,2 km, rating 4,3, jumlah ulasan 220.

**Langkah 1: derajat keanggotaan**

- Harga: MURAH = (50.000 − 25.000) / (50.000 − 10.000) = **0,6250**; MAHAL = 0,3750.
- Jarak: DEKAT = (5 − 1,2) / 5 = **0,7600**; JAUH = 0,2400.
- Jam: CUKUP = (90 − 60) / (120 − 60) = **0,5000**; TERBATAS = 0,5000.
- Popularitas: rating BAGUS = (4,3 − 3,5) / 1 = 0,8000; rating BURUK = 0; ulasan BANYAK = (220 − 100) / 400 = 0,3000; ulasan SEDIKIT = (300 − 220) / 250 = 0,3200. Maka BAIK = min(0,8000; 0,3000) = **0,3000** dan BURUK = max(0; 0,3200) = **0,3200**.

**Langkah 2: 16 aturan** (angka dalam kurung = derajat keanggotaan variabel itu pada status yang disyaratkan aturan)

| No | Harga | Jarak | Jam | Popularitas | Bobot BAIK | Konsekuen | α = min(μ) | z | α·z |
|--:|:--|:--|:--|:--|--:|:--|--:|--:|--:|
| 1 | BAIK (0,6250) | BAIK (0,7600) | BAIK (0,5000) | BAIK (0,3000) | 100 | TINGGI | 0,3000 | 0,3000 | 0,0900 |
| 2 | BAIK (0,6250) | BAIK (0,7600) | BAIK (0,5000) | BURUK (0,3200) | 85 | TINGGI | 0,3200 | 0,3200 | 0,1024 |
| 3 | BAIK (0,6250) | BAIK (0,7600) | BURUK (0,5000) | BAIK (0,3000) | 80 | TINGGI | 0,3000 | 0,3000 | 0,0900 |
| 4 | BAIK (0,6250) | BAIK (0,7600) | BURUK (0,5000) | BURUK (0,3200) | 65 | TINGGI | 0,3200 | 0,3200 | 0,1024 |
| 5 | BAIK (0,6250) | BURUK (0,2400) | BAIK (0,5000) | BAIK (0,3000) | 70 | TINGGI | 0,2400 | 0,2400 | 0,0576 |
| 6 | BAIK (0,6250) | BURUK (0,2400) | BAIK (0,5000) | BURUK (0,3200) | 55 | TINGGI | 0,2400 | 0,2400 | 0,0576 |
| 7 | BAIK (0,6250) | BURUK (0,2400) | BURUK (0,5000) | BAIK (0,3000) | 50 | TINGGI | 0,2400 | 0,2400 | 0,0576 |
| 8 | BAIK (0,6250) | BURUK (0,2400) | BURUK (0,5000) | BURUK (0,3200) | 35 | RENDAH | 0,2400 | 0,7600 | 0,1824 |
| 9 | BURUK (0,3750) | BAIK (0,7600) | BAIK (0,5000) | BAIK (0,3000) | 65 | TINGGI | 0,3000 | 0,3000 | 0,0900 |
| 10 | BURUK (0,3750) | BAIK (0,7600) | BAIK (0,5000) | BURUK (0,3200) | 50 | TINGGI | 0,3200 | 0,3200 | 0,1024 |
| 11 | BURUK (0,3750) | BAIK (0,7600) | BURUK (0,5000) | BAIK (0,3000) | 45 | RENDAH | 0,3000 | 0,7000 | 0,2100 |
| 12 | BURUK (0,3750) | BAIK (0,7600) | BURUK (0,5000) | BURUK (0,3200) | 30 | RENDAH | 0,3200 | 0,6800 | 0,2176 |
| 13 | BURUK (0,3750) | BURUK (0,2400) | BAIK (0,5000) | BAIK (0,3000) | 35 | RENDAH | 0,2400 | 0,7600 | 0,1824 |
| 14 | BURUK (0,3750) | BURUK (0,2400) | BAIK (0,5000) | BURUK (0,3200) | 20 | RENDAH | 0,2400 | 0,7600 | 0,1824 |
| 15 | BURUK (0,3750) | BURUK (0,2400) | BURUK (0,5000) | BAIK (0,3000) | 15 | RENDAH | 0,2400 | 0,7600 | 0,1824 |
| 16 | BURUK (0,3750) | BURUK (0,2400) | BURUK (0,5000) | BURUK (0,3200) | 0 | RENDAH | 0,2400 | 0,7600 | 0,1824 |
| | | | | | | **Jumlah** | **4,4000** | | **2,0896** |

**Langkah 3: defuzzifikasi**

z\* = 2,0896 / 4,4000 = **0,4749**, sehingga **skor = 47,49**.

## 7. Keterbatasan yang perlu dinyatakan di laporan

Rumus di atas mengikuti spesifikasi proyek, dan pengujian pada data contoh menunjukkan sifat berikut: tempat yang **lebih baik atau sama di semua kriteria** belum tentu berskor lebih tinggi. Penyebabnya, aturan yang menyala lemah tetap ikut dalam rata-rata terbobot (aturan 16 pada contoh di atas menyala 0,24 dan menyumbang z = 0,76, padahal tempat ini tidak buruk di semua kriteria sekaligus). Pada data contoh dengan bobot bawaan, 12 dari 42 pasangan "A mendominasi B" berperingkat terbalik; pada simulasi acak sekitar sepertiga pasangan. Hal ini terdokumentasi di `src/engine/sanity.test.ts` (tes ditandai `it.fails` agar menjadi merah begitu metode diubah) dan diberi catatan di tab Perhitungan fuzzy. Keputusan mengubah metode ada pada pemilik proyek; ini bukan galat tampilan.

Hal lain: bobot tidak masuk langsung ke rumus skor, melainkan hanya menentukan konsekuen tiap aturan (TINGGI atau RENDAH). Karena itu menggeser bobot sedikit bisa tidak mengubah apa pun, lalu tiba-tiba mengubah banyak aturan sekaligus saat sebuah jumlah melewati ambang 50.

## 8. Cara memverifikasi

- `npm test`: tes unit untuk setiap fungsi keanggotaan (nilai batas), 16 aturan untuk beberapa set bobot, jam melewati tengah malam, tie-break, dan kesamaan angka UI dengan mesin.
- Tab **Perhitungan fuzzy** menampilkan langkah 1 sampai 3 di atas untuk tempat mana pun, dibaca langsung dari mesin.
