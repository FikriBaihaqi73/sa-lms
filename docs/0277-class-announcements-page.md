# Implementasi Halaman Pengumuman Kelas

**Fitur**: Pengelolaan pengumuman per kelas untuk Admin Institusi  
**Route**: `/class-announcements`  
**API**: `/class-announcements`

## Akses dan cakupan data

Semua endpoint memerlukan `Authorization: Bearer <JWT_TOKEN>` dan role `admin`. Backend mengambil institusi dari profil user login. Daftar, detail, tambah, ubah, hapus, dan statistik hanya mencakup kelas aktif milik institusi tersebut. ID pengumuman atau kelas lintas institusi menjawab `404`. Kelas yang soft-deleted dan pengumuman soft-deleted tidak ikut tampil atau dihitung.

## Endpoint

### Daftar dan pencarian

`GET /class-announcements?page=1&limit=6&search=ujian&classId=<uuid>`

Semua query opsional. `page` minimal 1; `limit` 1–100. `search` mencari judul dan isi; `classId` memfilter kelas. Respons sukses menggunakan envelope `{ status, code, message, data, meta }`, dengan `meta` berisi `totalData`, `totalPages`, `currentPage`, dan `perPage`. Setiap item memiliki `id`, `classId`, `title`, `content`, `createdAt`, dan `class`.

### Statistik

`GET /class-announcements/stats`

```json
{
  "status": "success",
  "code": 200,
  "message": "Class announcement statistics retrieved successfully",
  "data": { "total": 12, "classesReached": 5, "thisWeek": 3, "classesWithoutAnnouncements": 2 }
}
```

`classesReached` menghitung kelas aktif dengan setidaknya satu pengumuman aktif. `classesWithoutAnnouncements` menghitung kelas aktif tanpa pengumuman aktif. `thisWeek` berarti dibuat dalam tujuh hari terakhir.

### Tambah dan ubah

`POST /class-announcements` dan `PATCH /class-announcements/:id` menerima JSON berikut (PATCH boleh mengirim sebagian field):

```json
{ "classId": "11111111-1111-4111-8111-111111111111", "title": "Jadwal penilaian", "content": "Penilaian dimulai hari Senin." }
```

`classId` wajib saat tambah, opsional saat ubah, dan harus menunjuk kelas aktif di institusi user. Judul wajib saat tambah, tidak kosong, maksimal 200 karakter. Isi opsional. Respons sukses berisi item pengumuman.

### Hapus

`DELETE /class-announcements/:id` melakukan soft delete dan mengembalikan envelope sukses.

## Alur frontend

Halaman memuat statistik, daftar berhalaman, dan pilihan kelas dari `GET /classes` yang sudah dibatasi institusi. Pencarian menunggu debounce 300 ms. Form menampilkan validasi lokal dan pesan validasi server per field. Konten dibersihkan memakai sanitizer konten modul sebelum cuplikan teks ditampilkan. Setelah mutasi berhasil, cache daftar dan statistik dimuat ulang.

## Validasi dan edge case

- Pilihan kelas kosong atau kelas lintas institusi ditolak; akses lintas institusi memberi 404.
- Pencarian/filter tanpa hasil menyediakan tombol reset; daftar kosong tanpa filter menyediakan aksi membuat pengumuman pertama.
- Statistik mengecualikan record soft-deleted dan kelas soft-deleted.
- Jika request daftar gagal, halaman menyediakan aksi coba lagi.
