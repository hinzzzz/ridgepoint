# PROGRESS

## Tahap
- [x] 1 Fondasi & desain (build + tes lulus; diverifikasi di awal tahap 2)
- [x] 2 Mesin fuzzy & data (build + 87 tes lulus; ada MASALAH METODE, lihat #1)
- [~] 3 Langkah Preferensi (kode lengkap; `npm run build` dan `npm test` ASLI BELUM DIJALANKAN, lihat "Verifikasi tahap 3")
- [~] 4 Halaman Hasil (kode lengkap; `npm run build` dan `npm test` ASLI BELUM DIJALANKAN, lihat "Verifikasi tahap 4")
- [~] 5 Finishing & deploy (kode lengkap; `npm run build` dan vitest ASLI BELUM DIJALANKAN, lihat "Verifikasi tahap 5" dan "QA akhir")

## Selesai (tahap 5)
- **Mode gelap penuh**: token di `src/styles/index.css` untuk tiga keadaan (ikut sistem, manual terang, manual gelap; manual selalu menang). Tint tile peta, warna latar peta, kontrol zoom/atribusi, warna ridge hero, dan seri grafik SVG memakai token (`--tile-filter`, `--map-bg`, `--sky-700`, `--slate`, …) sehingga ikut berganti. `TombolTema` (siklus sistem > terang > gelap, `localStorage` kunci `ridgepoint:tema`, label ARIA + live region), skrip kecil di `index.html` menerapkan pilihan sebelum cat pertama, `theme-color` ikut. Logika di `src/lib/tema.ts` (+5 tes).
- **Ekspor**: CSV (UTF-8 BOM, CRLF, titik desimal, kutip digandakan, awalan apostrof melawan injeksi rumus, blok `# Preferensi` di atas tabel) dan XLSX (lembar `Hasil` + `Preferensi`, `write-excel-file` hanya dengan fitur yang sudah dipakai template), keduanya memuat preferensi dan, per tempat, derajat BAIK serta poin (bobot x derajat) tiap kriteria. Cetak/PDF: `CetakHasil` (100 baris teratas + preferensi, dirender hanya saat mencetak lewat `beforeprint`/tombol) + `@media print` terang paksa, `@page` A4. Logika murni `features/hasil/ekspor.ts` (+8 tes), berkas/DOM di `eksporFile.ts` (dimuat malas lewat `import()`).
- **Aksesibilitas**: skip link diperbaiki (versi lama `href="#konten"` akan dianggap rute baru oleh HashRouter), fokus dipindah ke `<main>` + judul dokumen diperbarui tiap pindah rute, `nav` berlabel, `footer`, batas kontrol formulir ber-kontras (`--control-line`), skrip kontras `npm run kontras` (+4 tes), `prefers-reduced-motion` global (sudah ada) dipertahankan.
- **Performa**: `Hasil` dimuat malas per rute (`React.lazy`), form Preferensi, tab hasil, peta, modul ekspor, dan pustaka Excel sudah dimuat malas. Lihat bagian ukuran bundel di bawah.
- **Ketahanan**: rute `*` -> halaman 404 (`TidakDitemukan`), `ErrorBoundary` tingkat aplikasi + per rute (di-reset saat pindah rute), `Suspense` untuk rute malas, berkas > 10 MB dan non-.xlsx ditolak dengan pesan jelas (sudah ada), perbaikan `Math.min(...array)` pada berkas besar (`validate.ts`: spread ratusan ribu argumen melempar RangeError; kini `reduce`), tombol Ganti Data (sudah ada), penyimpanan opsional data terurai di IndexedDB (`data/simpanLokal.ts`; validasi ketat saat dibaca, pemulihan hanya atas klik, tombol Hapus data tersimpan, gagal = diam-diam; +4 tes untuk validasi).
- **Polish**: favicon SVG (ikut tema), meta (deskripsi, `color-scheme`, `theme-color` dua tema, Open Graph), `<noscript>`, footer privasi, kode mati dihapus (`Placeholder.tsx`, teks placeholder).
- **Dokumentasi**: `README.md`, `docs/METODE.md` (contoh hitung satu tempat dibuat dari engine asli, bukan dihitung terpisah).
- **Deploy**: `.github/workflows/deploy.yml` (Node 22, `npm ci`, `npm test`, `npm run kontras`, `npm run build`, `upload-pages-artifact`, `deploy-pages`); sumber Pages harus "GitHub Actions" (ditulis di workflow dan README); `.gitignore` dirapikan. Tidak ada dependensi baru, jadi `package-lock.json` tetap sinkron dengan `package.json`.

## Verifikasi tahap 5 (JUJUR)
- Sesi ini TANPA jaringan dan tanpa `node_modules`: `npm ci`, `npm run build`, vitest asli, Vite, dan `tsc` atas TSX (tidak ada `@types/react`) TIDAK dijalankan. Jangan dianggap lulus.
- Yang benar-benar dijalankan:
  1. Seluruh berkas `*.test.ts` lewat shim vitest buatan sendiri (`tsx`, sementara, tidak ikut zip): **165 lulus, 5 gagal**. Kelima kegagalan semuanya di `src/data/validate.test.ts` (blok "berkas .xlsx nyata") karena paket `read-excel-file`/`write-excel-file` tidak terpasang; BUKAN temuan atas kode. Tes tahap 5 baru: `ekspor` 8, `kontras` 4, `tema` 5, `simpanLokal` 4 = 21, semuanya lulus.
  2. `tsc --strict --noUnusedLocals --noUnusedParameters` atas modul murni + tesnya (`kontras`, `tema`, `ekspor`, skrip kontras): bersih. Berkas TSX baru ditulis hati-hati terhadap tipe tetapi TIDAK dikompilasi.
  3. `npm run kontras` (`tsx scripts/kontras.ts`): 48/48 pasangan lolos AA (tabel di bawah); blok gelap manual dan otomatis identik.
  4. Chromium asli (Playwright) dengan halaman uji statis yang memuat `index.css` apa adanya (tanpa Tailwind): 6 kombinasi (sistem terang/gelap x data-theme tanpa/terang/gelap) menghasilkan warna latar/teks/kartu/latar peta/filter tile/`color-scheme` yang benar; `@media print` memaksa putih-hitam bahkan saat sistem dan manual gelap, menyembunyikan `.no-cetak`, menampilkan `.cetak-saja`; di layar `.cetak-saja` tersembunyi. Ini menguji kaskade CSS, BUKAN aplikasi sebenarnya.
  5. Render sisi-server dengan React 19 asli (ikon distub): `CetakHasil` (130 hasil -> 100 baris + catatan batas), `TombolTema` tanpa `localStorage`, `ErrorBoundary` tanpa galat.
- Perbaikan hasil audit kontras (hitungan dengan token lama): batas isian `--line` terhadap kartu 1,53:1 dan terhadap latar 1,36:1 (butuh 3:1) -> token `--control-line` (4,10 dan 3,62 terang; 4,02 dan 4,59 gelap). Mode gelap lama (belum ada tombol, hanya media query): seri harga `--sky-700` 2,63:1, seri jarak `--slate` 1,80:1, teks angka batang 2,63:1 dan 1,80:1 -> token gelap lebih terang (6,68 dan 7,50). Pasangan lain sudah lolos.

### Hasil skrip kontras (`npm run kontras -- --md`)
| Tema | Pasangan | Rasio | Min | Hasil |
|---|---|---:|---:|---|
| terang | Teks isi di latar halaman (--fg / --bg) | 14.98 | 4.5 | lolos |
| terang | Teks isi di kartu (--fg / --surface) | 16.93 | 4.5 | lolos |
| terang | Teks sekunder di latar halaman (--muted / --bg) | 7.28 | 4.5 | lolos |
| terang | Teks sekunder di kartu (--muted / --surface) | 8.23 | 4.5 | lolos |
| terang | Tombol utama (teks) (--on-primary / --primary) | 14.98 | 4.5 | lolos |
| terang | Status OK (teks) di kartu (--ok / --surface) | 6.47 | 4.5 | lolos |
| terang | Status peringatan (teks) di kartu (--warn / --surface) | 5.93 | 4.5 | lolos |
| terang | Status galat (teks) di kartu (--bad / --surface) | 6.89 | 4.5 | lolos |
| terang | Status galat (teks) di latar halaman (--bad / --bg) | 6.10 | 4.5 | lolos |
| terang | Teks angka batang grafik (di atas seri harga) (--surface / --sky-700) | 5.64 | 4.5 | lolos |
| terang | Teks angka batang grafik (di atas seri jarak) (--surface / --slate) | 8.23 | 4.5 | lolos |
| terang | Teks angka batang grafik (di atas seri jam) (--surface / --ok) | 6.47 | 4.5 | lolos |
| terang | Teks angka batang grafik (di atas seri popularitas) (--surface / --warn) | 5.93 | 4.5 | lolos |
| terang | Cincin fokus di latar halaman (--accent / --bg) | 3.42 | 3 | lolos |
| terang | Cincin fokus di kartu (--accent / --surface) | 3.87 | 3 | lolos |
| terang | Batas kolom isian/pilihan di kartu (--control-line / --surface) | 4.10 | 3 | lolos |
| terang | Batas kolom isian/pilihan di latar halaman (--control-line / --bg) | 3.62 | 3 | lolos |
| terang | Seri grafik harga di kartu (--sky-700 / --surface) | 5.64 | 3 | lolos |
| terang | Seri grafik jarak di kartu (--slate / --surface) | 8.23 | 3 | lolos |
| terang | Seri grafik jam di kartu (--ok / --surface) | 6.47 | 3 | lolos |
| terang | Seri grafik popularitas di kartu (--warn / --surface) | 5.93 | 3 | lolos |
| terang | Ikon aksen (unggah) di kartu (--accent / --surface) | 3.87 | 3 | lolos |
| terang | Segmen cincin bobot "jam" di kartu (--sky / --surface) | 3.87 | 3 | lolos |
| terang | Segmen cincin bobot "popularitas" di kartu (--slate-300 / --surface) | 3.25 | 3 | lolos |
| gelap | Teks isi di latar halaman (--fg / --bg) | 14.98 | 4.5 | lolos |
| gelap | Teks isi di kartu (--fg / --surface) | 13.13 | 4.5 | lolos |
| gelap | Teks sekunder di latar halaman (--muted / --bg) | 11.03 | 4.5 | lolos |
| gelap | Teks sekunder di kartu (--muted / --surface) | 9.68 | 4.5 | lolos |
| gelap | Tombol utama (teks) (--on-primary / --primary) | 11.03 | 4.5 | lolos |
| gelap | Status OK (teks) di kartu (--ok / --surface) | 7.99 | 4.5 | lolos |
| gelap | Status peringatan (teks) di kartu (--warn / --surface) | 8.99 | 4.5 | lolos |
| gelap | Status galat (teks) di kartu (--bad / --surface) | 7.27 | 4.5 | lolos |
| gelap | Status galat (teks) di latar halaman (--bad / --bg) | 8.29 | 4.5 | lolos |
| gelap | Teks angka batang grafik (di atas seri harga) (--surface / --sky-700) | 6.68 | 4.5 | lolos |
| gelap | Teks angka batang grafik (di atas seri jarak) (--surface / --slate) | 7.50 | 4.5 | lolos |
| gelap | Teks angka batang grafik (di atas seri jam) (--surface / --ok) | 7.99 | 4.5 | lolos |
| gelap | Teks angka batang grafik (di atas seri popularitas) (--surface / --warn) | 8.99 | 4.5 | lolos |
| gelap | Cincin fokus di latar halaman (--accent / --bg) | 6.54 | 3 | lolos |
| gelap | Cincin fokus di kartu (--accent / --surface) | 5.73 | 3 | lolos |
| gelap | Batas kolom isian/pilihan di kartu (--control-line / --surface) | 4.02 | 3 | lolos |
| gelap | Batas kolom isian/pilihan di latar halaman (--control-line / --bg) | 4.59 | 3 | lolos |
| gelap | Seri grafik harga di kartu (--sky-700 / --surface) | 6.68 | 3 | lolos |
| gelap | Seri grafik jarak di kartu (--slate / --surface) | 7.50 | 3 | lolos |
| gelap | Seri grafik jam di kartu (--ok / --surface) | 7.99 | 3 | lolos |
| gelap | Seri grafik popularitas di kartu (--warn / --surface) | 8.99 | 3 | lolos |
| gelap | Ikon aksen (unggah) di kartu (--accent / --surface) | 5.73 | 3 | lolos |
| gelap | Segmen cincin bobot "jam" di kartu (--sky / --surface) | 3.84 | 3 | lolos |
| gelap | Segmen cincin bobot "popularitas" di kartu (--slate-300 / --surface) | 4.02 | 3 | lolos |

48/48 pasangan lolos AA; blok gelap manual vs otomatis: identik

### Ukuran bundel (JUJUR: TIDAK DIUKUR)
`vite build` tidak bisa dijalankan, jadi ukuran bundel produksi TIDAK diketahui; angka berikut BUKAN laporan bundel. Yang terukur (esbuild `--bundle --minify`, hanya modul murni): mesin `engine/index.ts` 5,2 kB (2,4 kB gzip), `logika.ts` 12,6 kB (5,3 kB gzip), `ekspor.ts` 2,7 kB (1,4 kB gzip), `simpanLokal.ts` 2,0 kB (1,0 kB gzip). Dari tahap 2: `read-excel-file` dan `write-excel-file` masing-masing ±14 kB gzip (klaim tahap itu, tidak dicek ulang). Lakukan di mesin ber-jaringan: `npm run build` lalu baca tabel ukuran Vite (target: chunk awal tidak memuat leaflet, excel, dan halaman Hasil).

## QA akhir (jujur)
Legenda: LOLOS = benar-benar dijalankan dan lulus; GAGAL = dijalankan dan gagal; TIDAK DIUJI = tidak bisa/tidak sempat dijalankan.

| # | Pemeriksaan | Hasil |
|--:|:--|:--|
| 1 | `npm run build` (tsc + vite build) | TIDAK DIUJI (tanpa jaringan/node_modules) |
| 2 | `npm test` dengan vitest asli | TIDAK DIUJI. Shim buatan sendiri: 165 lulus, 5 gagal (paket Excel tak terpasang) |
| 3 | tsc strict atas modul murni + tes | LOLOS |
| 4 | tsc atas seluruh TSX (tahap 3, 4, 5) | TIDAK DIUJI (kode TSX tahap 3-5 belum pernah dikompilasi sungguhan) |
| 5 | Kontras WCAG AA semua pasangan token (terang+gelap) | LOLOS (48/48, skrip + tes) |
| 6 | Kaskade mode gelap (6 kombinasi) dan cetak di Chromium | LOLOS (halaman uji statis, bukan aplikasi) |
| 7 | SSR `CetakHasil`, `TombolTema`, `ErrorBoundary` | LOLOS |
| 8 | Alur penuh di browser: upload > preferensi > hasil > ekspor dengan data contoh | TIDAK DIUJI (aplikasi tidak bisa di-build/dijalankan di sesi ini) |
| 9 | Berkas CSV/XLSX hasil ekspor terbuka benar di Excel/LibreOffice | TIDAK DIUJI. Isi CSV teruji lewat tes; penulisan XLSX (`write-excel-file`) belum pernah dijalankan |
| 10 | Dialog cetak/PDF nyata (tata letak A4, `beforeprint` + `flushSync`) | TIDAK DIUJI (hanya kaskade CSS cetak yang diuji) |
| 11 | Tombol tema di aplikasi, tidak berkedip saat muat, peta gelap secara visual | TIDAK DIUJI |
| 12 | Peta Leaflet (hasil, preferensi), bottom sheet, GPS | TIDAK DIUJI (sejak tahap 3-4) |
| 13 | IndexedDB nyata (simpan, pulihkan, hapus, refresh) | TIDAK DIUJI. Hanya validasi data terbaca yang diuji (4 tes) |
| 14 | 404, Error Boundary, lazy route, fokus pindah rute di browser | TIDAK DIUJI (hanya render SSR ErrorBoundary tanpa galat) |
| 15 | Urutan fokus keyboard, pembaca layar, 375 px | TIDAK DIUJI. Audit manual HANYA berupa tinjauan kode; tidak ada uji alat bantu |
| 16 | Berkas besar (mendekati 10 MB), ribuan tempat, performa sensitivitas | TIDAK DIUJI |
| 17 | Workflow GitHub Actions berjalan | TIDAK DIUJI (belum pernah dijalankan; sintaks ditulis dari pola standar) |
| 18 | `npm audit` | TIDAK DIUJI di sesi ini (catatan tahap 2: 3 kerentanan devDependency vitest) |

## MASALAH DIKETAHUI (tambahan tahap 5)
- Kode TSX tahap 3, 4, dan 5 belum pernah dikompilasi; harap jalankan `npm install && npm run build && npm test` dulu. Waspadai: tipe `write-excel-file/browser` (cast `as unknown as Sheet<unknown>[]` dan `as never` dipakai), `react-leaflet` v5, ikon lucide (`DatabaseBackup`, `Compass`).
- Penanda/lingkaran peta (Leaflet `pathOptions`, `L.divIcon`) memakai warna hex tetap; di peta gelap kontrasnya belum dinilai visual. `.pin-*` memakai token sehingga ikut tema.
- Slider bawaan (`input[type=range]`, `accent-color`) dan jalur `RentangGanda` (`bg-line`) belum diaudit kontras non-teksnya; kolom isian dan pilihan sudah memakai `border-control`.
- Kontras dihitung untuk pasangan yang terdaftar di `src/lib/kontras.ts` (`PASANGAN`); pasangan baru yang ditambahkan nanti harus didaftarkan. Opasitas `bg-ok/15` (lencana) dan teks di atasnya tidak dihitung.
- Ekspor CSV memakai koma dan titik desimal. Excel berlokal Indonesia kadang memakai titik koma sebagai pemisah; bila kolom menumpuk, pakai Data > Dari Teks/CSV atau unduh XLSX.
- Pencetakan dibatasi 100 baris teratas (disebut di cetakan); seluruh baris lewat CSV/XLSX.
- IndexedDB menyimpan seluruh `Place[]` terurai (bisa puluhan MB untuk data sangat besar); kuota penuh = gagal diam-diam.
- Tab Analisis (sensitivitas) menjalankan ulang pipeline penuh; untuk ribuan tempat belum diukur.
- Masalah #1 (metode Tsukamoto sesuai SPEC) tetap; tidak diubah. Dijelaskan di `docs/METODE.md` bagian 7.
- Tidak ada uji komponen React dan tidak ada eslint.

## Selesai (tahap 4)
- Rute `/hasil` (`features/hasil/HalamanHasil.tsx`, `Hasil`): dijaga (tanpa `tersimpan` -> `Navigate` ke `/preferensi`; bila data juga tak ada, Gerbang meneruskan ke Beranda dengan pesan). 0 hasil -> `EmptyState` + saran penyebab dari `saranNol` + tombol Ubah preferensi. Ringkasan preferensi (lokasi, waktu, harga, jarak, bobot) + tombol Ubah preferensi (ke `/preferensi`; form terisi dari localStorage, tombol Cari Rekomendasi menghitung ulang). Tab ARIA (panah kiri/kanan, Home/End, roving tabindex), hanya tab aktif yang dipasang, transisi `.tab-masuk` (mati saat reduced-motion), tiap tab dimuat malas + `Suspense` skeleton + `BatasGalat` (error boundary dengan tombol Coba lagi).
- Tab Ringkasan: perbandingan 3 teratas berdampingan (sorot terbaik per baris, dengan teks sr-only), peta Leaflet dimuat malas (`PetaHasil.tsx`; penanda bernomor untuk 50 teratas, sisanya titik kecil; posisi pengguna; hanya 10 penanda teratas yang bisa difokus keyboard, sisanya lewat daftar), daftar kartu (nama, skor, harga, jarak, rating, status jam, alasan otomatis) dengan sinkron dua arah kartu <-> penanda, panel detail (alamat, tautan Google Maps hanya http/https, jadwal hari kunjungan, rincian per kriteria, tombol ke Perhitungan). Desktop: peta sticky + panel daftar; HP: `BottomSheet.tsx` yang bisa ditarik (pointer) atau lewat keyboard (panah/Home/End/Enter), 3 titik henti.
- Tab Semua hasil: pencarian (nama/alamat), urut per kolom (`aria-sort`), paginasi 50/halaman bila > 100 baris (<= 100 satu halaman), tombol Rincian -> tab Perhitungan untuk tempat itu.
- Tab Perhitungan fuzzy: pilih tempat (select + sebelumnya/berikutnya), 1 nilai mentah, 2 derajat keanggotaan dengan 5 mini-grafik SVG (harga, jarak, jam, rating, ulasan; penanda nilai; titik tekuk ikut digambar) + popularitas gabungan, 3 tabel 16 aturan (kombinasi, mu, konsekuen, alpha, z, alpha x z, jumlah), 4 z* dan skor. Semua angka dibaca dari `rincian` engine; `langkahFuzzy` (logika.ts) hanya menyusun tampilan dan titik kurva dengan MEMANGGIL fungsi keanggotaan engine.
- Tab Analisis (grafik SVG buatan sendiri, `grafik.tsx`): kontribusi kriteria 3 teratas (batang bertumpuk, pola garis agar tidak hanya bergantung warna, tabel sr-only), histogram sebaran skor + statistik, sensitivitas bobot (4 slider memakai `ubahBobot`: total 100, min 10, terkait; hitung ulang langsung lewat `jalankanPipeline`; tanda naik/turun/tetap; ringkasan jumlah naik/turun; tombol kembali ke bobot awal; indikator "Peringkat stabil" = urutan 3 teratas sama pada tiap bobot digeser +/-10 poin, daftar variasi penyebab bila tidak).
- Logika murni + tes: `features/hasil/logika.ts`, `logika.test.ts` (22 tes). Teks UI di `S.hasil`.

## Verifikasi tahap 4 (JUJUR)
- Sesi ini TANPA jaringan dan tanpa `node_modules`: `npm install`, `npm run build`, vitest asli, dan Vite TIDAK dijalankan. Jangan dianggap lulus.
- Yang benar-benar dijalankan: (a) 22 tes `logika.test.ts` lewat shim vitest buatan sendiri (`tsx`) -> 22 lulus. Termasuk bukti angka UI = engine: objek aturan sama (`toBe`), skor/z*/sum alpha sama, `evaluasi` dijalankan ulang dari masukan mentah memberi rincian yang persis sama (`toEqual`), jumlah 16 baris = sum alpha/alpha*z/z*, titik kurva grafik = fungsi keanggotaan engine, derajat grafik = derajat rincian. (b) Tes engine/preferensi lama lewat shim: lulus kecuali 3 tes yang butuh `toMatchObject`/`arrayContaining` (kekurangan shim, bukan temuan), dan tes data yang butuh paket Excel (tak terpasang). (c) `tsc --strict --noUnusedLocals` atas modul logika + tes + semua TSX hasil dengan STUB tipe react/leaflet/router: tidak ada galat nyata (sisa hanya parameter event implisit akibat stub). (d) Render sisi-server dengan React 19 ASLI (stub lucide/router) untuk Analisis, Semua hasil (130 baris -> 3 halaman), Fuzzy, Grafik, Kartu, Detail (tautan `javascript:` tidak menjadi href), BatasGalat: semua lolos; skrip sementara sudah dihapus.
- Belum pernah dijalankan/dirender: Leaflet/peta (penanda bernomor, sinkron klik, panTo), bottom sheet (drag/keyboard/snap), tampilan visual 1280/375 px, mode gelap, kontras warna grafik, transisi tab, fokus keyboard menyeluruh, dan seluruh tahap 3 (lihat di atas).

## MASALAH DIKETAHUI (tambahan tahap 4)
- Masalah #1 (metode Tsukamoto sesuai SPEC bisa memberi peringkat terbalik pada tempat yang mendominasi) tetap ada; tab Perhitungan memuat catatan jujur tentang ini, tidak mengubah metode.
- "Kontribusi kriteria" = bobot x derajat BAIK: gambaran kecocokan, BUKAN dekomposisi eksak skor (skor berasal dari 16 aturan); sudah dijelaskan di UI.
- Stabilitas dihitung pada variasi +/-10 poin per kriteria (definisi saya; SPEC tidak merinci) dan membandingkan URUTAN 3 teratas (bukan hanya himpunannya).
- Analisis sensitivitas menjalankan ulang pipeline penuh tiap geser slider (dengan `useDeferredValue`); untuk ribuan tempat belum diukur.
- Halaman `/preferensi` tidak menampilkan pesan khusus saat dialihkan dari `/hasil` kosong (Beranda menampilkan pesan, Preferensi tidak).
- Ekspor hasil (disebut di SPEC "Hasil") belum dibuat; tidak diminta di tahap 4.
- Penanda peta bernomor memakai `L.divIcon` HTML; hanya angka peringkat yang masuk ke HTML (bukan teks dari berkas).

## Selesai (tahap 3)
- Rute `/preferensi` dijaga (`features/preferensi/Gerbang.tsx`): tanpa data valid -> `Navigate` ke Beranda dengan pesan (banner `role=alert` di Beranda). Form dimuat malas (Leaflet tidak masuk bundel Beranda).
- Lokasi: GPS otomatis saat halaman dibuka (bila belum ada lokasi tersimpan) + tombol Gunakan GPS; galat izin ditolak / tidak tersedia / timeout 10 dtk / tak didukung dengan pesan ramah. Klik peta (react-leaflet + OSM, tint biru via CSS `.peta-biru`, titik data = CircleMarker kecil, biru terang = lolos filter). Lat/lng manual (form + tombol Terapkan; koma/titik desimal). Reducer `lokasi.ts`: pilihan peta/manual mengunci, GPS terlambat (sukses maupun gagal) diabaikan sampai Ulang (Ulang juga memicu GPS lagi).
- Waktu: hari + jam kunjungan (default sekarang), jam pulang (default +2 jam; lebih awal dari kunjungan = keesokan harinya, ada petunjuk), tombol "Pakai waktu sekarang".
- Harga: `RentangGanda` (`components/ui/range.tsx`): dua handle `role=slider`, drag pointer, panah/PageUp/PageDown/Home/End, input angka berformat Rp (Enter/blur), batas dari data (`batasDariData`, langkah menyesuaikan lebar, tanpa Infinity).
- Jarak: slider + input + kotak centang "Semua jarak" (= 0 di mesin).
- Bobot: 4 slider terkait (`bobot.ts`: total 100, min 10, maks 70, pembagian proporsional metode sisa terbesar, tie-break tetap harga>jarak>jam>popularitas), batang bertumpuk SVG + total, tombol reset, ringkasan teks ("Prioritas utama: harga (35%), lalu ...").
- Pratinjau langsung (`filterKeras`): jumlah lolos; bila 0, kotak peringatan + saran penyebab (`diagnosis.ts`: harga/jarak/keduanya/waktu/bukan di tempat).
- Cari Rekomendasi: loading (jeda 250 ms), `jalankanPipeline`, simpan ke `HasilProvider` (`data/hasil.tsx`, `useHasil()`: `tersimpan {pref, hasil, dibuatPada}`; dibuang bila data berganti), lalu `navigate('/hasil')`.
- localStorage (`penyimpanan.ts`, kunci `ridgepoint:preferensi`, versi skema 1): simpan otomatis (tunda 400 ms), try/catch, toast sekali bila gagal; muat memvalidasi bidang per bidang; JSON rusak -> toast + bawaan; versi lain -> dibuang diam-diam. Hari/jam hanya dipulihkan bila disimpan pada hari kalender yang sama.
- Layout: desktop 2 kolom (form | peta + ringkasan + tombol, sticky), mobile 1 kolom dengan bilah aksi menempel di bawah; peta ditaruh sesudah kartu Lokasi di mobile. Landmark/ARIA: region berlabel, `aria-live` untuk status lokasi dan pratinjau, label tiap kontrol.
- Komponen baru di `ui`: `Select`, `Checkbox`, `RentangGanda`; `Slider` kini mendukung `disabled`/`describedBy` (tinggi 24 px untuk sentuhan). Hook `lib/useMedia.ts`. Teks di `S.pref`.
- Tes baru (src/features/preferensi): `bobot.test.ts`, `koordinat.test.ts`, `lokasi.test.ts`, `preferensi.test.ts` (harga, model, penyimpanan, diagnosis).

## Verifikasi tahap 3 (JUJUR)
- Lingkungan sesi ini TANPA jaringan dan tanpa `node_modules`: `npm install`, `npm run build`, dan vitest asli TIDAK bisa dijalankan. Jangan dianggap lulus.
- Yang benar-benar dijalankan: 40 tes logika baru lewat shim vitest minimal buatan sendiri (`tsx`; shim diuji bisa gagal) -> 40 lulus; `tsc --strict --noUnusedLocals` pada modul logika murni -> bersih; `tsc` longgar atas berkas TSX baru dengan stub tipe react/leaflet -> tidak ada galat di kode tahap 3 (galat tersisa hanya artefak stub / berkas lama).
- Belum pernah dirender: tampilan, tint biru peta, drag handle, GPS, layout mobile, mode gelap. Semuanya perlu dicek manual.

## Selesai (tahap 2)
- Mesin `src/engine` (TS murni, tanpa React/DOM): geo, time, membership, rules, tsukamoto, filters, pipeline (+ index.ts, testutil.ts untuk tes). Rincian skor lengkap (keanggotaan, 16 aturan dengan alpha/z/alpha*z, sum alpha, z*, skor) tersedia untuk UI tahap 4.
- Data `src/data`: columns, numbers (angka ID/en-US), validate (laporan galat per baris: nomor baris, kolom, alasan; baris buruk dilewati), parseXlsx, template (lembar Data+Petunjuk), contoh (generator 40 tempat fiktif), unduh, store (React Context: `DataProvider`/`useData`, status kosong/memuat/siap/galat, `muat`, `reset`).
- UI: Dropzone Beranda fungsional (drag & drop + pilih berkas, loading, error, ringkasan: jumlah valid, rentang harga, baris dilewati dengan daftar yang bisa dibuka, peringatan), tombol Lanjut ke Preferensi, Ganti Data, Unduh template, Pakai data contoh. Data bertahan saat pindah halaman.
- `public/contoh-data.xlsx` (40 tempat fiktif; dibuat `npm run buat:contoh` dari `scripts/buat-contoh.ts`; ada tes agar berkas tidak basi).
- Tes (Vitest, 87): jam lewat tengah malam (18:00-02:00, tutup 00:00, sisa dari hari sebelumnya, bungkus pekan), buka_24_jam, angka ID & en-US, batas semua fungsi keanggotaan, 16 aturan untuk 6+ set bobot, jarak maks = 0, tie-break (skor, jarak, nama, id), sum alpha = 0, validasi per baris, tulis->baca .xlsx nyata (contoh, template, sel waktu Excel, berkas rusak).
- Diverifikasi: `npm run build` OK, `npm test` OK. Smoke test browser (Chromium, 1280px, mode terang): data contoh, berkas dengan 2 baris buruk (daftar tampil benar), kolom hilang, berkas bukan xlsx, .csv, unduh template; tanpa error konsol.

## Pilihan library Excel
- Baca: `read-excel-file` 9.3.20; tulis (template/contoh): `write-excel-file` 4.1.1. Bukan paket npm "xlsx" (tidak lagi dirilis di npm dan punya kerentanan yang diketahui). Alasan: ringan (chunk dimuat malas, ±14 kB gzip masing-masing; bundel awal tidak membengkak), API sederhana untuk browser, mengembalikan nilai sel mentah (angka tetap `number` sehingga presisi koordinat terjaga; sel teks tidak diubah; sel waktu menjadi `Date` basis UTC yang kami konversi ke menit), satu jalur `universal` yang sama jalan di browser dan di tes Node.

## MASALAH DIKETAHUI
1. **Tes sanity GAGAL pada metode sesuai SPEC (tidak disembunyikan, tidak dilonggarkan).** Tempat yang lebih baik/sama di semua kriteria bisa mendapat skor/peringkat lebih buruk.
   - Pada data contoh (peringkat penuh, jarak maks 0, bobot 35/30/20/15, 25 sama rata, dan 10/10/10/70): 12 dari 42 pasangan "A mendominasi B" berperingkat terbalik di tiap set bobot. Contoh bobot default: Sambal Kita (#8, 54,8) mendominasi Rumah Teh Kenanga (#2, 73,4).
   - Acak (harga/jarak dalam rentang pengguna, 9 set bobot x 20.000 pasangan): ±33% pasangan melanggar, selisih terbesar ±70 poin.
   - Penyebab (analisis, bukan perbaikan terverifikasi): konsekuen TINGGI memberi z = alpha dan RENDAH z = 1 - alpha, lalu z* = Σ(alpha·z)/Σ(alpha). Aturan yang menyala lemah (alpha kecil) menyumbang z rendah bila TINGGI, tinggi bila RENDAH; aturan yang menyala "tegas" mendominasi rata-rata. Tempat yang nilainya di tengah-tengah (mis. rating 3,85) bisa kalah dari tempat yang jelas buruk di kriteria berbobot kecil (rating 1,1), karena aturan TINGGI yang ditentukan variabel berbobot besar menyala dengan alpha ±0,91 pada tempat kedua. Menjadikan popularitas komplementer (BURUK = 1 - BAIK) saja TIDAK memperbaiki (±32% masih melanggar).
   - Dua tes di `src/engine/sanity.test.ts` menegaskan properti sebenarnya dan dibungkus `it.fails` (lulus selama properti dilanggar, MERAH begitu metode diperbaiki sebagai pengingat melepas `.fails`). Dua tes sanity lain (terbaik vs terburuk; jarak 0 vs 5 km pada tempat hampir sempurna) lulus. Metode TIDAK saya ubah karena SPEC menentukan rumusnya; keputusan perubahan ada pada pemilik proyek.
2. Kasus sum alpha = 0 ditangani (skor netral 50) dan diuji, tetapi dengan fungsi keanggotaan saat ini tidak bisa terjadi pada masukan nyata (diuji 5.000 acak). Dipertahankan sebagai pengaman.
3. `npm audit`: 3 kerentanan di rantai devDependency vitest (tinypool, @vitest/mocker); hanya test runner, tidak masuk bundel produksi. Perbaikannya butuh naik major vitest (5.x); belum dilakukan.
4. Dropzone baru dicek visual hanya di 1280px mode terang. Belum dicek: mode gelap, 375px, aksesibilitas keyboard penuh.
5. Harga fuzzy memakai titik tengah (harga_min+harga_max)/2 (keputusan saya; SPEC tidak merinci), lihat SPEC.md "Keputusan implementasi".
6. Masih belum ada: toggle dark manual, eslint/stylelint, uji komponen React.

## Keputusan
- Tahap 3: harga maks pengguna selalu dibatasi data (tanpa Infinity); GPS otomatis dicoba saat halaman dibuka bila belum ada lokasi tersimpan; waktu tersimpan hanya dipulihkan di hari yang sama; bobot dipisah dari engine (`BOBOT_DEFAULT` dipakai ulang); data tidak disimpan di localStorage.
- Warna sky tidak dipakai untuk teks isi; tombol utama memakai ink. Dialog memakai <dialog> native. Grafik nanti SVG sendiri.
- Store memakai React Context (tanpa Zustand, nol dependensi tambahan).
- Pustaka Excel dimuat malas (dynamic import).

## LANGKAH BERIKUTNYA
1. Di mesin ber-jaringan: `npm install && npm run build && npm test`; perbaiki galat tipe pada TSX tahap 3-5 bila ada; baca tabel ukuran bundel dan catat di sini.
2. `npm run dev`: jalankan alur penuh (data contoh > preferensi > hasil > CSV/XLSX/cetak), coba tombol tema, 375 px dan 1280 px, keyboard-only, refresh lalu Pulihkan data.
3. Putuskan masalah #1 (metode Tsukamoto) lalu bila diubah perbarui `tsukamoto.ts`, lepas `.fails`, `docs/METODE.md` bagian 7, dan catatan di tab Perhitungan.
4. Dorong ke GitHub, atur Pages > Source = GitHub Actions, pantau workflow pertama.
