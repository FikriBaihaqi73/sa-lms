# 0262 - Filter Jenis Tugas pada Kelola Tugas Ujian

## Status

Implementasi selesai dan menunggu konfirmasi mentor untuk keputusan bisnis berikut:

- “Kategori” ditafsirkan sebagai **Jenis Tugas** (`assignmentTypeId`).
- Kartu statistik tetap merupakan ringkasan keseluruhan tugas pada ujian, bukan hasil filter.
- Filter tidak disimpan ke URL.

## Gejala dan akar masalah

Halaman `Kelola Tugas Ujian` hanya memiliki filter pencarian dan status publikasi. Data tugas ujian sudah menyimpan relasi Jenis Tugas dan menampilkannya pada tabel/dialog, tetapi belum menyediakan filter Jenis Tugas.

Selain itu, dropdown Jenis Tugas sebelumnya tidak menampilkan status loading, error, atau data kosong secara jelas. Jalur helper lama juga mengubah error menjadi array kosong untuk menjaga kompatibilitas pemakai lain.

## Perubahan backend

Parameter query `assignmentTypeId` ditambahkan pada:

- `packages/shared/src/schemas/examination-task.schema.ts`
- `packages/shared/src/infrastructure/repository/examination-task.repository.ts`
- `apps/api/src/examination-task/examination-task.controller.ts`

Filter diterapkan pada daftar dan hitungan pagination/meta melalui kondisi query daftar. Perhitungan statistik tidak diubah dan tetap mencakup seluruh tugas pada ujian.

Contoh request:

```text
GET /examinations/{examinationId}/tasks?page=1&limit=10&assignmentTypeId={uuid}
```

Parameter kosong tidak dikirim. UUID yang tidak valid ditolak oleh validasi Zod.

## Perubahan web

Pada `apps/web/src/features/examinations/tasks` ditambahkan:

- Filter Jenis Tugas dengan opsi `Semua jenis tugas`.
- Kombinasi server-side dengan pencarian dan status publikasi.
- Reset pencarian, status, Jenis Tugas, dan halaman ke halaman pertama.
- Empty state khusus ketika filter tidak menemukan tugas.
- Loading, error, retry, dan empty state untuk opsi Jenis Tugas.
- Pengambilan seluruh halaman opsi Jenis Tugas bila response menyediakan metadata pagination.
- Keterangan statistik: `Seluruh tugas pada ujian ini`.

Field Jenis Tugas pada dialog tetap opsional. Tugas tanpa Jenis Tugas tetap dapat disimpan ketika master kosong atau gagal dimuat.

## Hal yang tidak diubah

- Tidak ada perubahan schema Prisma, migrasi, seed, atau penulisan database.
- Tidak ada sinkronisasi URL.
- Tidak ada perubahan route, `__root.tsx`, sidebar, atau aturan akses.
- Statistik tidak mengikuti filter.

## Temuan terpisah di luar cakupan

Temuan berikut sengaja tidak diperbaiki pada task ini:

- Endpoint `/assignments` belum ter-scope institusi.
- Filter `dateFrom/dateTo` tersedia pada API Ujian tetapi belum dirender di halaman Ujian.
- Statistik `/examinations/stats` tidak mengikuti filter halaman Ujian.
- Opsi class-subject pada halaman Ujian dibatasi 100 data pada halaman pertama.
- Tabel Jenis Tugas dapat kosong dan belum memiliki seed default.

## Verifikasi

- Baseline web: 10 test file, 25 test lulus.
- Web setelah perubahan: 11 test file, 29 test lulus.
- Test controller/service API examination-task: 7 test lulus.
- Build TypeScript web: lulus.
- Build NestJS API: lulus.
- Build shared dengan SWC: lulus.
- Database tidak diverifikasi karena `DATABASE_URL` tidak tersedia.
