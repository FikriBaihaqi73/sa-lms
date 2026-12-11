# Buku dan Bab

## Endpoint

Semua endpoint berikut memerlukan `Authorization: Bearer <token>` dan role `admin`. Institusi dibaca dari profil pengguna yang login. ID buku, bab, atau mata pelajaran kelas dari institusi lain menghasilkan `404`.

Semua request menggunakan `Content-Type: application/json` untuk body JSON. `GET /modules` menerima query opsional: `page`, `limit`, `search`, `class_subject_id`, `is_published`, dan `is_locked`. ID pada path harus berupa ID yang valid.

| Method | URL | Kegunaan |
|---|---|---|
| `GET` | `/modules` | Daftar buku, mendukung `page`, `limit`, `search`, `class_subject_id`, `is_published`, dan `is_locked` |
| `GET` | `/modules/:id` | Detail buku dan bab aktif terurut menurut `sortOrder` |
| `POST` | `/modules` | Membuat buku tanpa bab |
| `PATCH` | `/modules/:id` | Mengubah detail, mapel kelas, urutan, status terbit, atau kunci buku |
| `DELETE` | `/modules/:id` | Menghapus buku secara lunak |
| `POST` | `/module-contents` | Menambahkan bab ke buku |
| `PATCH` | `/module-contents/:id` | Mengubah bab atau memindahkannya ke buku lain dalam institusi yang sama |
| `DELETE` | `/module-contents/:id` | Menghapus bab secara lunak |

## Membuat buku

Pilih mata pelajaran kelas yang tersedia bagi institusi pengguna. Deskripsi boleh kosong; menyimpan buku tidak membuat bab.

```json
{
  "class_subject_id": "67bfa39c-43f1-4df2-bc24-81d09df7d123",
  "title": "Ekosistem",
  "description": "<p>Komponen biotik dan abiotik</p>",
  "display_order": 1,
  "is_published": false,
  "is_locked": false
}
```

Contoh respons sukses (`201`; `data` memuat record buku yang dibuat):

```json
{
  "status": "success",
  "message": "Learning module created successfully",
  "data": {
    "id": "e44d5c19-fb10-48e2-b13c-29a39a2ff11a",
    "class_subject_id": "67bfa39c-43f1-4df2-bc24-81d09df7d123",
    "title": "Ekosistem",
    "description": "<p>Komponen biotik dan abiotik</p>",
    "display_order": 1,
    "is_published": false,
    "is_locked": false,
    "moduleContents": []
  },
  "code": 201
}
```

Contoh error ketika ID atau mapel kelas tidak ada di institusi pengguna (`404`):

```json
{
  "status": "error",
  "message": "Buku tidak ditemukan",
  "data": null,
  "code": 404
}
```

Buka `/modules/:id` setelah sukses untuk menampilkan buku dan bab.

## Menambah bab

`sortOrder` boleh dikirim untuk menentukan posisi. Jika kosong, API mengisi angka setelah nomor urut tertinggi yang sudah ada. `contentType` adalah label teks bebas yang wajib diisi; server membuang spasi di awal/akhir dan membatasi nilainya maksimal 50 karakter. Nilai lama `text`, `video`, `pdf`, `link`, dan `document` tetap diterima.

```json
{
  "moduleId": "e44d5c19-fb10-48e2-b13c-29a39a2ff11a",
  "title": "Komponen Ekosistem",
  "contentType": "text",
  "content": "<p>Ekosistem terdiri atas komponen biotik dan abiotik.</p>",
  "sortOrder": 1
}
```

`PATCH` buku menerima field yang sama dengan pembuatan secara parsial. `PATCH` bab menerima `moduleId`, `title`, `contentType`, `content`, dan `sortOrder` secara parsial.

Contoh respons detail buku (`200`; bab soft delete tidak disertakan dan daftar diurutkan naik):

```json
{
  "status": "success",
  "message": "Learning module detail retrieved successfully",
  "data": {
    "id": "e44d5c19-fb10-48e2-b13c-29a39a2ff11a",
    "title": "Ekosistem",
    "description": "<p>Komponen biotik dan abiotik</p>",
    "moduleContents": [
      {
        "id": "ba9e7d56-11bb-4bc9-b5a0-7213b2cc2f15",
        "title": "Komponen Ekosistem",
        "contentType": "text",
        "content": "<p>Komponen biotik dan abiotik.</p>",
        "sortOrder": 1
      }
    ]
  },
  "code": 200
}
```

HTML deskripsi dan isi bab disaring pada klien sebelum ditampilkan. Bila detail gagal dimuat, halaman menampilkan pesan gagal; respons `404` menampilkan keadaan buku tidak ditemukan. Buku tanpa bab menampilkan keadaan kosong dengan tombol **Tambah Bab**.

## Alur antarmuka

1. Daftar buku dapat dicari dan difilter berdasarkan mapel kelas, status terbit, dan status kunci.
2. Pilih kartu buku untuk membuka detail. Halaman detail mengambil ulang data berdasarkan ID, termasuk setelah refresh browser.
3. Pilih kartu lembar untuk membuka `/modules/:moduleId/chapters/:chapterId`. Route `chapterId=new` membuka lembar kosong dalam mode edit; setelah tersimpan, antarmuka pindah ke ID bab yang baru. Halaman membaca bab dari detail buku sehingga ID bab yang bukan milik buku pada URL, sudah dihapus, atau di luar institusi menghasilkan keadaan tidak ditemukan.
4. Isi, tautan HTML yang lolos sanitasi, dan berkas lama tetap dapat dibuka dari halaman bab. Label tipe khusus tampil sesuai teksnya dan tidak mengubah cara isi ditampilkan.
5. Tambahkan, ubah, atau hapus bab dari halaman bab. Urutan bab mengikuti `sortOrder`.
6. Ubah judul, deskripsi, mapel kelas, urutan buku, status terbit, dan kunci melalui form buku.
