# DESIGN – SPK Asisten Lab

Desain editorial yang bersih, tenang, dan presisi untuk menampilkan data kandidat serta langkah perhitungan SPK.

## Warna (token di `src/styles/index.css`)

| Token | Hex | Pakai |
|:--|:--|:--|
| ink | `#091d36` | teks utama, tombol utama, latar mode gelap |
| slate | `#3a4e7a` | teks sekunder |
| sky | `#5e83ba` | ikon, fokus, aksen |
| mist | `#c2d2e9` | border, latar lembut |
| paper | `#f1f1f0` | latar mode terang |

Turunan: `ink-700`, `slate-300`, `sky-700`, `mist-100`. Status: `ok` `#1f6b45`, `warn` `#8a5a00`, `bad` `#a3322b` (mode gelap: `#6fd1a0`, `#f0c36a`, `#ff9a92`).
Mode terang/gelap mengikuti `prefers-color-scheme` dengan tombol siklus manual (sistem, terang, gelap).

## Tipografi

Fraunces (judul besar) + Plus Jakarta Sans (UI dan teks isi), self-host melalui `@fontsource`. Angka skor dan nilai tabel menggunakan kelas `.num` (`tabular-nums`).

## Tata Letak

Navigasi tiga langkah: **Beranda** (`/`) → **Pengaturan** (`/pengaturan`) → **Hasil** (`/hasil`).
Radius standar `10px` (`md`) dan `16px` (`lg`), garis batas `1px`, dan dukungan penuh untuk `prefers-reduced-motion` serta mode cetak.
