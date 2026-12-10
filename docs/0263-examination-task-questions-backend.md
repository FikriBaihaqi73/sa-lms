# 0263 — Backend Soal Tugas Ujian

Tahap ini menambahkan backend form builder soal terstruktur untuk `ExaminationTasks`. Implementasi memakai relasi database, bukan JSON. Perubahan tidak menambahkan endpoint baru: soal dikirim melalui endpoint create dan update tugas yang sudah ada.

## Asumsi desain

- Satu tugas ujian memiliki banyak soal.
- Satu soal dapat memiliki banyak opsi.
- Tipe yang tersedia: `multiple_choice`, `checkbox`, `short_answer`, dan `paragraph`.
- Belum ada kunci jawaban, bobot per soal, jawaban siswa, atau submission siswa.
- Tugas lama tanpa soal tetap valid dan tetap dapat dipakai.
- `questions` pada PATCH menggunakan replace-all. Ini aman selama belum ada jawaban siswa. Setelah jawaban siswa tersedia, mekanisme ini harus diganti menjadi upsert berdasarkan ID/versioning.

## Model dan migration

Model baru:

- `ExaminationTaskQuestions`: pertanyaan, tipe, deskripsi, status wajib, `allowOther`, dan urutan.
- `ExaminationTaskQuestionOptions`: label pilihan dan urutan.
- `ExaminationTaskQuestionType`: enum empat tipe soal.

Migration manual:

`packages/shared/src/prisma/migrations/20261205000000_create_examination_task_questions/migration.sql`

Migration membuat enum, dua tabel, index foreign key, serta relasi cascade pada database. Migration tidak dijalankan oleh agent.

## Kontrak create

`POST /examinations/:examinationId/tasks`

Payload lama tetap valid. Field `questions` opsional.

```json
{
  "title": "Ujian Pemrograman Dasar",
  "instructions": "Jawab semua pertanyaan.",
  "isPublished": false,
  "maximumScore": 100,
  "questions": [
    {
      "questionType": "multiple_choice",
      "prompt": "Bahasa yang digunakan untuk styling web adalah?",
      "description": null,
      "isRequired": true,
      "allowOther": false,
      "options": [
        { "label": "HTML" },
        { "label": "CSS" },
        { "label": "SQL" }
      ]
    },
    {
      "questionType": "paragraph",
      "prompt": "Jelaskan fungsi API.",
      "isRequired": true,
      "allowOther": false
    }
  ]
}
```

`sortOrder` tidak dikirim client. Backend memakai index array, dimulai dari `0`, untuk urutan soal dan opsi.

## Kontrak update

`PATCH /examinations/:examinationId/tasks/:taskId`

- Tanpa `questions`: hanya metadata yang berubah; soal tidak disentuh.
- `questions: [...]`: soal aktif lama dan opsinya di-soft-delete, lalu daftar baru dibuat dalam transaksi yang sama dengan update metadata.
- `questions: []`: semua soal dan opsi aktif di-soft-delete.

Contoh menghapus semua soal:

```json
{
  "questions": []
}
```

## Respons detail

`GET /examinations/:examinationId/tasks/:taskId` mengembalikan metadata tugas dan soal aktif yang sudah diurutkan.

```json
{
  "status": "success",
  "message": "Detail tugas ujian berhasil dimuat.",
  "code": 200,
  "data": {
    "id": "task-id",
    "title": "Ujian Pemrograman Dasar",
    "isPublished": false,
    "questions": [
      {
        "id": "question-id",
        "questionType": "multiple_choice",
        "prompt": "Bahasa styling web?",
        "description": null,
        "isRequired": true,
        "allowOther": false,
        "sortOrder": 0,
        "options": [
          { "id": "option-id", "label": "CSS", "sortOrder": 0 }
        ]
      }
    ]
  }
}
```

Respons list tidak mengirim seluruh soal. Setiap item list mengirim `questionCount`, yaitu jumlah soal yang `deletedAt`-nya masih null.

## Validasi

- Maksimal 100 soal per payload.
- `prompt`: trim, 1–1000 karakter.
- `description`: opsional, maksimal 2000 karakter.
- Label opsi: trim, 1–500 karakter.
- Maksimal 20 opsi per soal.
- `multiple_choice` dan `checkbox`: jumlah opsi ditambah `allowOther` minimal 2.
- Label opsi tidak boleh duplikat secara case-insensitive dalam satu soal.
- `short_answer` dan `paragraph`: tidak boleh memiliki opsi dan `allowOther` harus false.
- `isRequired` default false.
- `allowOther` default false.
- Validasi metadata tugas lama tetap berlaku.

Semua error validasi dikembalikan melalui mekanisme Zod yang sudah ada agar field dan alasan kegagalan dapat ditampilkan client.

## Scope dan soft delete

Scope institusi tetap diperiksa melalui `examination -> classSubject -> class.institution_id`. Query detail memfilter tugas, soal, dan opsi dengan `deletedAt: null`. Query list hanya mengembalikan jumlah soal aktif. Soft delete tugas menyembunyikan semua soal melalui filter tugas aktif; soal tidak perlu diubah satu per satu ketika tugas dihapus.

## Tahap berikutnya

Keputusan mentor masih diperlukan untuk:

- kunci jawaban dan bobot per soal;
- jawaban siswa dan submission;
- penilaian otomatis/manual;
- akses guru;
- penggantian replace-all menjadi upsert berbasis ID ketika jawaban siswa sudah ada.
