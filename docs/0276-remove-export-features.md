# Penghapusan Fitur Export - Task 0276

## Yang dihapus

- Kontrol ekspor CSV/JSON pada Log Aktivitas.
- Pembuatan CSV dan tombol ekspor daftar guru.
- Ekspor daftar presensi dan ekspor overview presensi.
- Ekspor CSV pada Hasil Belajar Siswa, termasuk state, handler, props, toast, dan ikon terkait.
- Test yang mengharapkan tombol atau handler ekspor aktif.

## Yang dipertahankan

- Unduh atau buka lampiran submission, modul, dan soal karena itu adalah akses ke berkas yang diunggah pengguna, bukan ekspor data tabel.
- Endpoint `GET /files/:id/download`, service/controller file, upload, dan validasi format berkas.
- Keyword `export` TypeScript dan barrel export.
- Dokumentasi historis yang memang menjelaskan tidak adanya fitur ekspor.

## Verifikasi

- Baseline sebelum perubahan: 13 file test dan 104 test lulus.
- Setelah perubahan: jalankan test fitur terdampak, seluruh `src/features`, typecheck, dan ESLint pada file yang diubah.
- Pencarian sisa ekspor harus hanya menemukan attachment/upload atau keyword TypeScript yang bukan fitur ekspor.
- `pnpm build` belum diverifikasi di lingkungan agent.
