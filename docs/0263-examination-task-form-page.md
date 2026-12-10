# 0263 — Halaman Form Tugas Ujian

## Tahap 1 dan Tahap B

Dialog `Tambah Tugas Ujian` diubah menjadi halaman form penuh untuk mode tambah dan ubah. Tahap B menambahkan builder soal terstruktur pada halaman yang sama. Metadata, pengaturan, lampiran, dan alur publikasi Tahap 1 tetap dipertahankan.

## Route

- `GET /examinations/:examinationId/tasks` — daftar tugas ujian.
- `/examinations/:examinationId/tasks/create` — membuat tugas baru.
- `/examinations/:examinationId/tasks/:taskId/edit` — mengubah tugas yang sudah ada.

Semua endpoint API tetap memakai autentikasi dan otorisasi admin yang sudah ada.

## Bagian form

1. Header form: judul dan instruksi/deskripsi.
2. Jenis Tugas: opsional, dengan state loading, error, dan kosong.
3. Jadwal Pelaksanaan: tanggal, jam, dan durasi.
4. Penilaian: nilai maksimum 0–1000.
5. Lampiran Soal: satu file, maksimum 10 MB.
6. Status Publikasi: Draf atau Terbit.
7. Pratinjau read-only pada layar lebar.

Tanggal dan jam tetap menggunakan dua input terpisah. Nilai lokal dikonversi ke ISO ketika dikirim dan dikembalikan ke nilai lokal saat mode ubah.

## Builder soal

- Tab `Soal` dan `Pengaturan` memisahkan builder dari metadata lama.
- Tipe yang tersedia: `multiple_choice`, `checkbox`, `short_answer`, dan `paragraph`.
- Soal dapat ditambah, diduplikasi, dihapus, dan dipindahkan dengan tombol panah.
- Pilihan dapat ditambah, diubah, atau dihapus; pilihan ganda dan checkbox mendukung `Lainnya`.
- Validasi client mengikuti backend: maksimal 100 soal, prompt 1–1000 karakter, deskripsi maksimal 2000, opsi 1–20 dan label 1–500, minimal dua pilihan efektif, serta label opsi unik tanpa membedakan huruf besar-kecil.
- Preview di sisi kanan bersifat read-only dan menampilkan jumlah soal. Daftar tugas menampilkan `N soal` atau `Tanpa soal`.

## Perilaku penyimpanan

- `Simpan sebagai Draf` selalu mengirim `isPublished: false`.
- `Simpan & Terbitkan` meminta konfirmasi lalu mengirim `isPublished: true`.
- `Batal` langsung kembali jika form belum berubah.
- Jika form berubah, `Batal` meminta konfirmasi `Buang perubahan?`.
- Setelah berhasil, daftar tugas dan statistik di-invalidasi oleh mutation hook lalu halaman kembali ke daftar.
- Error validasi HTTP 400 dipetakan ke field jika server mengirim `fieldErrors`. Error lain ditampilkan sebagai toast pesan server.
- Saat membuat tugas, `questions` hanya dikirim jika ada soal.
- Saat mengubah tugas, `questions` selalu dikirim sebagai array. Backend menerapkan replace-all; array kosong menghapus semua soal aktif.

## Payload API

Payload tetap sama seperti sebelum perubahan:

```json
{
  "title": "Soal Praktik Web API",
  "assignmentTypeId": null,
  "instructions": "Kerjakan sesuai petunjuk",
  "fileId": null,
  "scheduledAt": "2026-12-10T08:00:00.000Z",
  "durationMinutes": 90,
  "maximumScore": 100,
  "isPublished": false
}
```

Field opsional yang kosong dikirim sebagai `null`, sesuai perilaku dialog lama. Nilai `maximumScore: 0` dipertahankan sebagai `0`.

## Aksesibilitas

- Label dan input memiliki hubungan yang jelas atau accessible name.
- Urutan keyboard mengikuti urutan form.
- Error validasi menggunakan `role="alert"`.
- Tombol simpan dinonaktifkan selama proses penyimpanan untuk mencegah klik ganda.

## Tahap berikutnya — menunggu keputusan mentor

Belum termasuk dalam tahap ini:

- Soal terstruktur dan opsi jawaban.
- Model relasional `ExaminationQuestions` dan `ExaminationQuestionOptions`.
- Tipe pilihan ganda, benar/salah, isian, esai, dan kotak centang.
- Kunci jawaban, bobot, dan urutan soal.
- Submission dan jawaban siswa.
- Penilaian otomatis/manual.
- Akses guru selain admin.
- Penambahan tabel database baru.

Jika fitur soal disetujui, tugas lama tanpa soal harus tetap valid dan desain yang direkomendasikan adalah tabel relasional baru, bukan kolom JSON.

## Kontrak soal Tahap B

Saat membuat tugas, `questions` hanya dikirim jika ada soal. Saat mengubah tugas, `questions` selalu dikirim sebagai array; backend melakukan replace-all, sehingga `questions: []` menghapus semua soal aktif.

```json
{
  "questions": [
    {
      "questionType": "multiple_choice",
      "prompt": "Bahasa untuk styling web?",
      "description": null,
      "isRequired": true,
      "allowOther": false,
      "options": [{ "label": "CSS" }, { "label": "HTML" }]
    }
  ]
}
```

Tugas lama tanpa soal tetap valid dan ditampilkan sebagai `Tanpa soal`. Mengubah tipe ke tipe teks menghapus opsi dan menonaktifkan `Lainnya`. Error server bertingkat seperti `questions.0.options.1.label` dipetakan ke field nested yang sesuai.
