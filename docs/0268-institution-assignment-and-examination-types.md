# 0268 — Jenis tugas dan jenis ujian per institusi

## Kontrak API

Gunakan `Authorization: Bearer <JWT>` dan `Content-Type: application/json` untuk body JSON. Kedua master, ujian dan tugas ujian memerlukan role `admin`. Server membaca institusi dari profil aktif pengguna. Jangan mengirim `institution_id` di body atau query.

| Method dan URL | Perilaku |
| --- | --- |
| `GET /assignment-types` | Semua jenis tugas aktif institusi dalam `data`, tanpa paginasi |
| `GET /examination-types?page=1&limit=10&search=UTS` | Cari nama atau deskripsi tanpa membedakan kapitalisasi. Default halaman 1 dan limit 10, maksimum 100 |
| `GET /{master}/:id` | Detail berdasarkan UUID |
| `POST /{master}` | Buat jenis atau pulihkan ID yang sudah dihapus dengan nama sama |
| `PATCH /{master}/:id` | Ubah nama atau deskripsi yang dikirim |
| `DELETE /{master}/:id` | Soft delete jika tidak ada pemakai aktif |

Ganti `{master}` dengan `assignment-types` atau `examination-types`. Nama wajib saat membuat, di-trim dan minimal satu karakter. Keunikan berlaku per master dan institusi berdasarkan nama persis. Deskripsi berupa string opsional. Saat pemulihan, deskripsi yang tidak dikirim menjadi `null`.

Contoh body POST atau PATCH untuk jenis ujian

```json
{"name":"UTS","description":"Ujian tengah semester"}
```

Contoh respons POST 201

```json
{
  "status": "success",
  "message": "Examination type created successfully",
  "code": 201,
  "data": {
    "id": "75aa7ec4-5318-41d1-b6e2-cdbcb2349365",
    "name": "UTS",
    "description": "Ujian tengah semester",
    "created_at": "2026-12-16T01:00:00.000Z",
    "updated_at": "2026-12-16T01:00:00.000Z"
  }
}
```

GET detail dan PATCH mengembalikan objek yang sama dengan kode 200. Contoh GET daftar dan DELETE

```json
{
  "status":"success","message":"Examination types retrieved successfully","code":200,
  "data":[{"id":"75aa7ec4-5318-41d1-b6e2-cdbcb2349365","name":"UTS","description":"Ujian tengah semester","created_at":"2026-12-16T01:00:00.000Z","updated_at":"2026-12-16T01:00:00.000Z"}],
  "meta":{"totalData":1,"totalPages":1,"currentPage":1,"perPage":10}
}
```

```json
{"status":"success","message":"Examination type deleted successfully","code":200,"data":{"success":true,"id":"75aa7ec4-5318-41d1-b6e2-cdbcb2349365"}}
```

## Integrasi ujian dan tugas ujian

1. Ambil pilihan melalui `GET /examination-types?page=1&limit=100`. Lanjutkan sampai `meta.totalPages`. Pisahkan cache dari jenis tugas biasa dan kosongkan cache saat berganti akun atau institusi.
2. Gunakan UUID dari master ujian pada `POST /examinations`, `PUT /examinations/:id`, `POST /examinations/:examinationId/tasks` dan `PATCH /examinations/:examinationId/tasks/:taskId`. Aturan berlaku juga untuk pembuatan ujian massal.
3. Baca `examinationTypeId` dan `examinationType` dari item daftar dan detail. Relasi berisi `id` dan `name`, atau `null`. Tugas tidak mewarisi jenis induk. Kirim `{"examinationTypeId":null}` untuk melepas jenis. Menghilangkan field saat update mempertahankan nilai lama.
4. Filter `GET /examinations` atau `GET /examinations/:examinationId/tasks` dengan `?examinationTypeId=75aa7ec4-5318-41d1-b6e2-cdbcb2349365`. Jangan kirim string kosong. Reset halaman saat filter berubah. Daftar dan total hasil berada di `data.data` dan `data.meta`. Statistik `data.stats` tetap merangkum semua tugas ujian itu.
5. Kirim `questions` hanya jika ingin mengganti soal. Array kosong menghapus semua soal aktif. Invalidate daftar dan detail setelah menyimpan.

Contoh POST ujian

```json
{"title":"Matematika","classSubjectId":"2b1808d5-562b-4937-9a41-f1652330e183","examinationTypeId":"75aa7ec4-5318-41d1-b6e2-cdbcb2349365"}
```

Contoh POST tugas ujian tanpa jenis

```json
{"title":"Soal aljabar","examinationTypeId":null,"isPublished":false}
```

Untuk tugas biasa, `POST /assignments` dan `PATCH /assignments/:id` tetap memakai `assignment_type_id`. Saat salah satu relasi berubah, server mencocokkan jenis aktif dengan institusi kelas dari modul akhir. CRUD `/assignments` belum dibatasi per institusi pengguna. Tautan empty state ke `/assignment-types` tetap menampilkan master tugas biasa.

## Error

Tampilkan pesan validasi di field terkait. Untuk 404, muat ulang pilihan. Untuk 409, periksa nama atau lepaskan pemakaian aktif lebih dahulu. Contoh respons terpisah

```json
{"status":"error","code":400,"message":"Validation failed","errors":[{"field":"examinationTypeId","message":"Jenis ujian tidak valid."}]}
```
```json
{"status":"error","code":403,"message":"Institution access is required","data":null}
```
```json
{"status":"error","code":404,"message":"Examination type not found","data":null}
```
```json
{"status":"error","code":409,"message":"Examination type name already exists","data":null}
```
```json
{"status":"error","code":409,"message":"Examination type is still in use","data":null}
```

## Migrasi dan verifikasi

Migration `20261216000000_scope_assignment_and_examination_types` memetakan pemakaian termasuk arsip melalui kelas. Satu institusi pemakai mempertahankan UUID lama, diprioritaskan yang memiliki tugas biasa. Institusi lain memperoleh salinan dengan isi dan timestamp sama. Ujian dan tugas ujian menggunakan satu pemetaan per jenis lama dan institusi. Kolom lama dilepas setelah verifikasi.

Sebelum menerapkan pada data berbeda, buat backup dan uji di salinan lokal terisi. Periksa jenis tanpa pemakai serta jalur modul atau ujian ke kelas yang tidak lengkap. Jika ditemukan, hentikan proses, konfirmasi pemilik dan siapkan pemetaan eksplisit yang disetujui atau perbaiki relasi sumber sebelum menguji ulang. Jangan menghapus jenis lama atau memilih institusi secara acak. Jika Prisma mencatat migration gagal, periksa rollback transaksi sebelum menyelesaikan status migration.

Untuk pengujian, arahkan `DATABASE_URL` khusus proses ke salinan lokal yang sudah diverifikasi. Dari root jalankan `pnpm --filter @repo/shared exec prisma migrate deploy --schema src/prisma`. Bandingkan ID, isi non-FK, nama, deskripsi, timestamp, status soft delete dan nilai null sebelum dan sesudah. Jumlah jenis tugas dapat bertambah sesuai jumlah institusi pemakai.
