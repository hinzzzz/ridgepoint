# Aturan Perubahan – Pembaruan Fuzzy Mamdani

Dokumen ini menjadi acuan wajib selama pembaruan model **Fuzzy Mamdani** agar menyerupai aplikasi *Fuzion* (himpunan 3 level, rule editable, playground) tanpa mengubah bagian aplikasi lainnya.

- **Yang BOLEH berubah**: engine Mamdani, `FuzzyTab` (grafik & kartu Mamdani), `Pengaturan` (menambah satu kartu "Model Fuzzy Mamdani"), sheet `"Fuzzy"` pada ekspor, tes Mamdani, `docs/METODE.md`, `HANDOFF.md`.
- **Yang TIDAK boleh berubah**: `Beranda`/`HeroBeranda`/`Dropzone`, `AppShell` & navigasi, tema/warna/CSS global, `SAW`, `WP`, `AHP`, `TOPSIS`, `Sugeno`, konsensus (logika), bobot, format file contoh, nama & urutan 8 sheet Excel, format penyimpanan lokal yang sudah ada.
- **Gaya**: pakai komponen di `src/components/ui`, token warna/kelas yang sudah ada, teks Indonesia lewat `src/lib/strings.ts` (hanya MENAMBAH kunci baru), jangan tambah dependensi baru tanpa izin.
- **Disiplin tahap**: setiap tahap harus lulus `test` + `build`. Jangan menyentuh file di luar daftar tahap.
- **Pembaruan tes lama**: jika sebuah tes lama gagal karena angka Mamdani memang berubah, perbarui HANYA angka itu dan laporkan.
