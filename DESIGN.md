# DESIGN – "Misty Ridge"
Siluet pegunungan berlapis (SVG) dengan kabut; tenang, presisi, editorial. Bukan dashboard bento 3D.

## Warna (token di `src/styles/index.css`)
| Token | Hex | Pakai |
|---|---|---|
| ink | #091d36 | teks, tombol utama, latar dark |
| slate | #3a4e7a | teks sekunder |
| sky | #5e83ba | ikon, fokus, aksen (±3,4:1 di atas terang: bukan untuk teks isi) |
| mist | #c2d2e9 | border, latar lembut |
| paper | #f1f1f0 | latar light |
Turunan: ink-700, slate-300, sky-700, mist-100. Status: ok #1f6b45, warn #8a5a00, bad #a3322b (dark: #6fd1a0, #f0c36a, #ff9a92).
Light/dark otomatis lewat prefers-color-scheme. Tombol utama = ink di atas paper (kontras tinggi).

## Tipografi
Fraunces (judul besar saja) + Plus Jakarta Sans (UI/teks), self-host via @fontsource. Angka skor: kelas `.num` (tabular).

## Bentuk & gerak
Grid 4/8 px; radius md 10 px, lg 16 px; border 1px mist; bayangan berwarna biru. Transisi 150 ms; parallax ridge ringan; mati saat prefers-reduced-motion.

## Layout
Wizard Data > Preferensi > Hasil. Hasil (tahap 4): map-first, peta besar + panel daftar; di HP menjadi bottom sheet.
