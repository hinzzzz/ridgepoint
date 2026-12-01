# SPEC – Ridgepoint (SPK rekomendasi tempat, Fuzzy Tsukamoto)

Nama aplikasi: konstanta `APP_NAME` di `src/lib/config.ts`. Semua teks UI: `src/lib/strings.ts`.

## Data (.xlsx)
Kolom wajib: nama_maps, harga_min, harga_max, rating, jumlah_ulasan, lat, lng, bisa_di_tempat (Ya/Tidak), buka_24_jam (Ya/Tidak), senin_buka, senin_tutup … minggu_buka, minggu_tutup (HH:MM atau "-"), alamat, link_maps.
Angka boleh format Indonesia (25.000 = 25000; 4,7 = 4.7; -7,756 = -7.756) atau en-US (25,000; 4.7). Baca nilai sel mentah bila tersedia agar presisi koordinat terjaga. Jangan memakai paket npm "xlsx"; library dipilih di tahap 2.

## Preferensi
Lokasi (GPS otomatis, klik peta, atau lat/lng manual); waktu kunjungan (hari & jam, default sekarang); jam pulang; rentang harga; jarak maks km (0 = semua); bobot 4 kriteria (harga, jarak, jam, popularitas) default 35/30/20/15, total selalu 100, minimum 10 per slider, slider saling terkait.

## Filter keras
bisa_di_tempat = Ya; koordinat valid; harga_min <= harga maks pengguna; jarak <= jarak maks (jika > 0); buka pada waktu kunjungan (24 jam selalu lolos; jam melewati tengah malam, mis. 18:00–02:00 atau tutup "00:00", wajib benar).

## Fuzzy Tsukamoto (rule base utuh)
Empat variabel masukan, masing-masing punya himpunan BAIK dan BURUK:
- Harga: MURAH/MAHAL relatif terhadap rentang pengguna.
- Jarak: DEKAT/JAUH relatif terhadap jarak maks (jika 0, pakai jarak terjauh antar kandidat).
- Jam: sisa menit antara jam pulang dan jam tutup; CUKUP (>=120) / TERBATAS (<60), linier di antaranya.
- Popularitas: BAIK = min(rating BAGUS [3,5→4,5], ulasan BANYAK [100→500]); BURUK = max(rating BURUK [4,0→3,0], ulasan SEDIKIT [300→50]).

16 aturan (semua kombinasi BAIK/BURUK), AND = min. Konsekuen monoton: TINGGI (mu(z)=z, z=alpha) dan RENDAH (mu(z)=1-z, z=1-alpha). Konsekuen = TINGGI bila jumlah bobot pengguna dari variabel berstatus BAIK pada aturan itu >= 50, selain itu RENDAH.
Skor z* = Σ(alpha_i·z_i) / Σ(alpha_i), tampil 0–100. Jika Σalpha = 0, skor netral 0,5.

## Hasil
Peringkat; 3 teratas dibandingkan; tabel semua hasil (cari, urut); rincian per tempat (keanggotaan, 16 aturan, alpha, z, z*); analisis (kontribusi kriteria, distribusi skor, sensitivitas bobot); ekspor.

## Keputusan implementasi (tahap 2)
- Harga yang dinilai fuzzy = titik tengah (harga_min + harga_max) / 2 tempat; filter keras tetap memakai harga_min. MURAH = 1 di <= harga min pengguna, 0 di >= harga maks pengguna; MAHAL = 1 - MURAH.
- DEKAT = 1 di 0 km, 0 di >= jarak maks; JAUH = 1 - DEKAT. Jarak maks = 0 -> jarak terjauh antar kandidat; bila itu 0 juga, DEKAT = 1 (tanpa NaN).
- Jam: sisa = jam tutup - jam pulang (>= 0). CUKUP naik 60 -> 120; TERBATAS = 1 - CUKUP. Tempat 24 jam: sisa 1440. Jam pulang < jam kunjungan = keesokan harinya.
- Jam tutup <= jam buka = tutup di hari berikutnya (18:00-02:00; tutup "00:00" = 24:00; buka 00:00 & tutup 00:00 = sehari penuh). Batas: buka <= t < tutup. Interval hari sebelumnya yang melewati tengah malam dihitung.
- Bobot dinormalkan ke total 100 sebelum ambang 50; total 0/tidak valid -> bobot default. Tempat dengan skor seri diurutkan: jarak, nama (A-Z), lalu nomor baris. Skor dibandingkan pada ketelitian 1e-9.
- Berkas: lembar "Data" bila ada, jika tidak lembar pertama. Header tak peka kapital/spasi; urutan kolom bebas. Kolom jam diabaikan bila buka_24_jam = Ya. Pemisah angka tunggal yang ambigu: kolom harga/ulasan -> 3 digit setelah pemisah = ribuan; kolom rating/lat/lng -> selalu desimal.
