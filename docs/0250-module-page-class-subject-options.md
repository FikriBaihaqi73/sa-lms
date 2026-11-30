# Perbaikan Mata Pelajaran Kelas pada Halaman Modul

Status: implementasi menunggu konfirmasi mentor untuk keputusan bisnis yang ditandai di bawah.

## Gejala dan akar masalah

- Opsi hanya mengambil halaman pertama `GET /class-subjects?page=1&limit=100`, sehingga data setelah 100 baris tidak tersedia.
- Label sebelumnya hanya memuat mata pelajaran dan kelas, tanpa tahun ajaran.
- Error dan kondisi kosong pada opsi tidak terlihat jelas.
- Modul sebelumnya tidak dibatasi ke institusi admin pada endpoint Modul.

## Perubahan backend

- Endpoint Modul sekarang mengambil `request.user.sub` pada seluruh endpoint.
- Modul dibatasi melalui `class_subject.class.institution_id` milik user.
- Create/update memvalidasi bahwa mata pelajaran kelas masih aktif dan berasal dari institusi yang sama.
- User tanpa institusi menerima `403` dengan pesan `Akun tidak memiliki institusi.`.
- Data di luar institusi menerima `404` generik: `Modul tidak ditemukan.` atau `Mata pelajaran kelas tidak ditemukan.`.
- P2002 dan P2003 dipetakan ke error berbahasa Indonesia.
- Tidak ada perubahan schema atau migrasi.

## Perubahan frontend

- Opsi Mata Pelajaran Kelas mengambil seluruh halaman sampai `meta.totalPages`, dengan batas pengaman 50 halaman.
- Label seragam: `Mata Pelajaran - Kelas (Tahun Ajaran)`.
- Relasi yang tidak lengkap memakai fallback `Mata pelajaran kelas tidak lengkap`.
- Filter dan dialog menampilkan loading, error dengan tombol coba lagi, serta kondisi kosong dengan tautan ke `/class-subjects`.
- Tombol simpan dialog nonaktif ketika opsi belum tersedia.
- Daftar Modul menampilkan pesan error server dan tombol coba lagi.
- Perilaku grup tetap tertutup secara default dan modul tetap dikelompokkan berdasarkan `class_subject_id`.

## Keputusan menunggu konfirmasi mentor

- Implementasi saat ini menyediakan mata pelajaran kelas dari semua tahun ajaran institusi, sesuai keputusan sementara task ini.
- Belum diputuskan apakah produk seharusnya hanya menampilkan tahun ajaran aktif.
- Mata pelajaran kelas yang belum memiliki modul belum ditampilkan sebagai grup kosong.
- Grup tetap tertutup secara default.

## Catatan data lama

Modul lama yang menunjuk mata pelajaran kelas institusi lain tidak lagi terlihat oleh admin institusi saat memakai endpoint Modul yang telah di-scope. Data tersebut tidak dihapus dan perlu ditinjau melalui proses administrasi yang sesuai.

## Kontrak frontend

Frontend tetap memakai response sukses lama dari endpoint Modul. Perubahan yang perlu diperhatikan hanya label, state loading/error/empty, dan kemungkinan `404` ketika class subject atau modul berada di institusi berbeda.
