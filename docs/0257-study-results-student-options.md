# 0257 — Opsi siswa pada Hasil Belajar

## Status

Perbaikan diterapkan pada branch `0257/fix-the-student-recap-in-study-results-page`. Keputusan bisnis berikut masih menunggu konfirmasi mentor:

- dropdown berisi seluruh siswa pada institusi admin;
- siswa yang sudah memiliki rekap tetap ditampilkan dan ditolak saat simpan jika duplikat;
- pencarian siswa belum ditambahkan;
- IPS/IPK tetap diinput manual.

## Gejala dan akar masalah

Dropdown siswa pada dialog “Tambah Hasil Belajar” tampak kosong. `GET /students` mengembalikan `data` bersarang karena service mengembalikan `{ data, meta }` lalu controller membungkusnya lagi dengan `ResponseHelper.success`. Parser study-results menganggap `response.data` langsung array, sehingga `.map()` gagal. Error tersebut sebelumnya ditelan dan dikembalikan sebagai array kosong.

Selain itu, frontend meminta `limit=200`, sedangkan repository siswa membatasi limit maksimal 100 dan hanya page pertama yang diambil.

## Perubahan frontend

`apps/web/src/features/study-results/api/study-results.ts` sekarang:

- menerima respons array langsung maupun `{ data: { data, meta } }`;
- mengambil semua halaman dengan `limit=100`;
- memakai batas pengaman 100 halaman;
- meneruskan error ke React Query;
- membentuk label `Nama (NIS)`;
- memakai `Tanpa nama (NIS)` bila nama kosong dan `Siswa tanpa data` bila NIS kosong.

Dialog study-results sekarang menampilkan loading, error + tombol “Coba lagi”, empty state dengan tautan `/students`, dan menonaktifkan tombol simpan saat opsi siswa belum tersedia. Pesan duplikat HTTP 409 ditampilkan di bawah dropdown siswa. Field errors server dipasang ke field form terkait.

## Perubahan backend

`StudyResultService` memetakan:

- Prisma `P2002` menjadi HTTP 409 dengan pesan `Hasil belajar untuk siswa, tahun ajaran, dan semester ini sudah ada.`;
- Prisma `P2003` menjadi HTTP 400 dengan pesan `Relasi data hasil belajar tidak valid.`.

Payload sukses tidak berubah. Tidak ada perubahan schema atau migrasi.

## Verifikasi

- Baseline web sebelum perubahan: 1 file, 9 test lulus.
- Test API study-result setelah perubahan: 3 suite, 37 test lulus.
- Test web study-results setelah perubahan: 2 file, 18 test lulus.

## Temuan terpisah yang tidak diperbaiki

- study-result belum memiliki institution scoping;
- `/class-students` belum memiliki institution scoping;
- Decimal Prisma belum dinormalisasi;
- limit pagination study-result belum diklamp;
- `/class-students/candidates` dapat membuat record Student secara otomatis.

Temuan-temuan tersebut berada di luar cakupan task ini.
