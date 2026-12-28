# 0273 — Halaman Nilai Ujian (admin)

Fitur ini membagi nilai ujian menjadi dua halaman. Semua endpoint di bawah membutuhkan bearer token admin dan hanya mengembalikan data dari institusi akun tersebut.

## Halaman 1 — ringkasan ujian

`GET /examination-scores/examinations?page=1&limit=10&search=&academicYearId=&classId=&subjectId=&status=all`

`status` bernilai `all`, `complete`, `incomplete`, atau `empty`. Respons sukses mengikuti format standar dan berisi `data`, `totalData`, `totalPages`, `currentPage`, dan `perPage`. Setiap item data memiliki `id`, `title`, `examinationDate`, `classSubject`, `participantCount`, `gradedCount`, `ungradedCount`, `averageScore`, `progressPercent`, dan `progress`.

Klik kartu ujian menuju `/examination-scores/:examinationId`.

## Halaman 2 — peserta ujian

`GET /examination-scores/examinations/:examinationId/participants?page=1&limit=10&search=&status=all`

Payload `data` berisi `examination`, `stats`, dan `participants`. Peserta berasal dari roster aktif kelas ujian. Record nilai yang sudah tersimpan digabungkan oleh server; pagination, pencarian, dan status tidak boleh dihitung ulang dari data halaman lain di frontend.

Pada kartu peserta, guru dapat membuat atau mengubah nilai melalui:

```http
POST /examination-scores
PATCH /examination-scores/:scoreId
```

Body create hanya menerima `examinationId`, `studentId`, `score` opsional, dan `notes` maksimal 1000 karakter. `gradedBy` dan `gradedAt` diambil server dari token dan waktu server. Nilai 0–100. Siswa harus terdaftar pada roster kelas ujian; duplikasi menghasilkan konflik.

Tombol Lihat Jawaban menampilkan keadaan kosong karena modul jawaban belum termasuk tahap ini. Tombol Hapus Jawaban sengaja nonaktif. Tidak ada schema, model, migrasi, atau endpoint jawaban yang dibuat dalam implementasi ini.

## Keamanan dan kesalahan

Controller memakai role admin. Record ujian/nilai yang berada di luar institusi diperlakukan sebagai tidak ditemukan. Error validasi mengembalikan field dan alasan melalui mekanisme Zod; konflik pasangan ujian-siswa mengembalikan HTTP 409.
