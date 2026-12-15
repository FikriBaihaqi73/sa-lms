# Jenis Ujian

Admin institusi membuka **Penilaian → Jenis Ujian** di `/examination-types`. Guard rute menolak akses role lain. Gunakan `apiFetch` dengan `Authorization: Bearer <JWT>` dan `Content-Type: application/json`. API menentukan institusi dari sesi pengguna.

## Alur antarmuka

1. Tampilkan jumlah jenis ujian, jumlah dengan dan tanpa deskripsi, serta persentase kelengkapan deskripsi dari seluruh jenis di institusi. Daftar menampilkan 10 baris secara default dan dapat diubah menjadi 25 atau 50 baris. Pencarian nama atau deskripsi dimulai 300 ms setelah pengguna selesai mengetik dan kembali ke halaman pertama. Jika koneksi gagal, pilih **Coba lagi**.
2. Pilih **Tambah Jenis Ujian** atau **Ubah**. Pangkas spasi di kedua ujung nama dan periksa panjangnya 1–100 karakter. Deskripsi opsional. Kirim string kosong untuk mengosongkan deskripsi saat mengubah.
3. Simpan dialog sampai server menerima perubahan. Untuk konflik nama, tampilkan pesan server dan pertahankan isian. Nama yang pernah dihapus dapat mengaktifkan kembali data dengan ID lama.
4. Konfirmasikan penghapusan dengan menampilkan nama jenis. Jika masih digunakan, lepaskan relasi di ujian dan tugas ujian terkait sebelum mencoba lagi. Setelah mutasi, muat ulang daftar dan pilihan. Jika halaman terakhir menjadi kosong, tampilkan halaman sebelumnya.
5. Ambil seluruh halaman pilihan dengan `limit=100` hingga `meta.totalPages`. Jika kosong, sediakan tautan ke `/examination-types`. Filter di `GET /examinations` dan `GET /examinations/:examinationId/tasks` memakai `?examinationTypeId=75aa7ec4-5318-41d1-b6e2-cdbcb2349365`. Kosongkan parameter dengan menghapusnya dari URL.
6. Gunakan `examinationType.name` untuk tampilan. Form Tambah dan Ubah Ujian tidak menampilkan pilihan jenis. Jangan kirim field jenis saat menyimpan ujian agar nilai lama tetap tersimpan. Untuk tugas ujian, simpan UUID pilihan pada `examinationTypeId`. Tugas baru dimulai tanpa jenis, terlepas dari jenis ujian induknya. Kirim `{"examinationTypeId":null}` saat melepas pilihan.

## Kontrak master

| Permintaan | Hasil |
| --- | --- |
| `GET /examination-types?page=1&limit=10&search=UTS` | Halaman hasil beserta metadata |
| `GET /examination-types/:id` | Satu jenis berdasarkan UUID |
| `POST /examination-types` | Jenis baru atau dipulihkan |
| `PATCH /examination-types/:id` | Jenis setelah perubahan |
| `DELETE /examination-types/:id` | Konfirmasi penghapusan |

Contoh body tambah dan ubah

```json
{"name":"UTS","description":"Ujian tengah semester"}
```

Contoh respons daftar

```json
{"status":"success","message":"Examination types retrieved successfully","code":200,"data":[{"id":"75aa7ec4-5318-41d1-b6e2-cdbcb2349365","name":"UTS","description":"Ujian tengah semester","created_at":"2026-12-16T01:00:00.000Z","updated_at":"2026-12-16T01:00:00.000Z"}],"meta":{"totalData":1,"totalPages":1,"currentPage":1,"perPage":10}}
```

Contoh konflik pada formulir dan konfirmasi hapus

```json
{"status":"error","code":409,"message":"Examination type name already exists","data":null}
```

```json
{"status":"error","code":409,"message":"Examination type is still in use","data":null}
```

Lihat [kontrak 0268](../../../docs/0268-institution-assignment-and-examination-types.md) untuk contoh respons mutasi, validasi dan hak akses.
