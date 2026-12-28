# 0272 — Enhance Exam Assignment Creation (Admin)

Dokumentasi ini menjelaskan pembaruan pada fitur tambah dan ubah tugas ujian di halaman **Kelola Tugas Ujian** (`/examinations/$examinationId/tasks/create` dan `/examinations/$examinationId/tasks/$taskId/edit`).

## Ringkasan Perubahan

1. **Unggah File Soal di Bagian Soal**:
   - Fitur **Unggah File Soal** dipindahkan dari tab **Pengaturan** ke tab **Soal** (`QuestionBuilder`) tepat di bawah toolbar pembuatan soal.
   - Mendukung berkas `PDF`, `DOC/DOCX`, `XLS/XLSX`, `ZIP`, `PNG`, dan `JPG/JPEG` dengan ukuran maksimal **10 MB**.
2. **Penghapusan Lampiran Soal & Nilai Akhir Ujian dari Pengaturan**:
   - Card **Lampiran Soal** dan card **Penilaian (Nilai Maksimum)** dihapus dari tab **Pengaturan**.
   - `maximumScore` pada tugas ujian kini dihitung otomatis dari akumulasi `points` seluruh soal (atau `null` jika belum ada soal).
3. **Pengaturan Poin per Soal**:
   - Setiap soal memiliki field `points` (rentang `0` – `1000`) untuk menentukan bobot nilai soal.
   - Toolbar tab **Soal** dan panel **Pratinjau** menampilkan akumulasi **Total Poin**.
4. **Penentuan Kunci Jawaban (`Pilihan ganda` & `Kotak centang`)**:
   - Setiap opsi pada tipe soal `multiple_choice` dan `checkbox` memiliki flag `isCorrect`.
   - `multiple_choice`: maksimal 1 opsi dapat ditandai sebagai kunci jawaban.
   - `checkbox`: satu atau lebih opsi dapat ditandai sebagai kunci jawaban.
5. **Penilaian Otomatis**:
   - Sistem menyediakan endpoint penilaian otomatis berdasarkan kunci jawaban dan akumulasi poin tiap soal.

## Endpoint Terkait

### 1. Buat / Perbarui Tugas Ujian
- `POST /examinations/:examinationId/tasks`
- `PATCH /examinations/:examinationId/tasks/:taskId`

**Request Body (contoh `questions`):**
```json
{
  "title": "Ujian Tengah Semester",
  "isPublished": true,
  "fileId": null,
  "questions": [
    {
      "questionType": "multiple_choice",
      "prompt": "Ibu kota Indonesia?",
      "isRequired": true,
      "allowOther": false,
      "points": 20,
      "options": [
        { "label": "Jakarta", "isCorrect": true },
        { "label": "Bandung", "isCorrect": false }
      ]
    },
    {
      "questionType": "checkbox",
      "prompt": "Bilangan prima?",
      "isRequired": true,
      "allowOther": false,
      "points": 30,
      "options": [
        { "label": "2", "isCorrect": true },
        { "label": "3", "isCorrect": true },
        { "label": "4", "isCorrect": false }
      ]
    }
  ]
}
```

**Validasi:**
- `points`: angka `0` sampai `1000`.
- `multiple_choice`: jika lebih dari satu opsi memiliki `isCorrect: true`, API mengembalikan `400 Bad Request` dengan pesan `"Soal pilihan ganda hanya dapat memiliki satu kunci jawaban."`.

### 2. Penilaian Otomatis Tugas Ujian
- `POST /examinations/:examinationId/tasks/:taskId/auto-grade`
- **Headers**: `Authorization: Bearer <JWT>` (role `admin`)

**Request Body:**
```json
{
  "studentId": "uuid-siswa-opsional",
  "answers": [
    {
      "questionId": "uuid-soal-pg",
      "selectedOptionIds": ["uuid-opsi-benar"]
    },
    {
      "questionId": "uuid-soal-checkbox",
      "selectedOptionIds": ["uuid-opsi-1", "uuid-opsi-2"]
    },
    {
      "questionId": "uuid-soal-esai",
      "textAnswer": "Jawaban teks siswa"
    }
  ]
}
```

**Response Sukses (`200 OK`):**
```json
{
  "status": "success",
  "code": 200,
  "message": "Penilaian otomatis tugas ujian berhasil dihitung.",
  "data": {
    "taskId": "uuid-task",
    "examinationId": "uuid-examination",
    "earnedPoints": 50,
    "totalPoints": 100,
    "percentageScore": 50,
    "correctCount": 2,
    "autoGradableCount": 2,
    "manualGradingCount": 1,
    "questionResults": [
      {
        "questionId": "uuid-soal-pg",
        "questionType": "multiple_choice",
        "points": 20,
        "earnedPoints": 20,
        "isCorrect": true,
        "hasAnswerKey": true,
        "requiresManualGrading": false
      }
    ]
  }
}
```

> Jika `studentId` disertakan, sistem otomatis menyimpan/memperbarui nilai akhir ke tabel `examination_scores` untuk pasangan `(examinationId, studentId)`.

## Database Migration

Migration ditambahkan di `packages/shared/src/prisma/migrations/20261214000000_add_points_and_answer_keys_to_examination_task_questions/migration.sql`:
- `examination_task_questions.points` (`DECIMAL(6, 2) NOT NULL DEFAULT 0`)
- `examination_task_question_options.is_correct` (`BOOLEAN NOT NULL DEFAULT false`)
