# 0275 — Penilaian Otomatis Tugas Ujian & Sinkronisasi ke Nilai Siswa

Dokumentasi ini menjelaskan alur penilaian otomatis, penilaian manual esai oleh guru, akumulasi nilai akhir, dan sinkronisasi otomatis ke halaman **Nilai Siswa** (`student_grades`).

## Alur Penilaian

1. **Pilihan Ganda (`multiple_choice`)**: Dinilai otomatis berdasarkan kunci jawaban (`isCorrect`).
2. **Kotak Centang (`checkbox`)**: Dinilai otomatis berdasarkan kesesuaian seluruh pilihan kunci jawaban yang dipilih siswa.
3. **Esai (`short_answer` / `paragraph`)**: Guru memberikan poin secara manual per soal pada halaman **Penilaian** (`/examinations/$examinationId/tasks/$taskId/submissions`).
4. **Akumulasi Nilai Akhir**:
   - Jika tidak ada soal esai, status pengumpulan langsung menjadi `graded` saat siswa mengumpulkan tugas.
   - Jika terdapat soal esai, status menjadi `pending_manual_grading` hingga seluruh soal esai selesai dinilai guru, lalu otomatis menjadi `graded` dengan total poin `autoScore + manualScore` dan persentase `0–100`.
5. **Sinkronisasi Otomatis ke Nilai Siswa**:
   - Saat status pengumpulan mencapai `graded`, sistem otomatis:
     1. Menyimpan/memperbarui nilai ujian siswa pada `examination_scores`.
     2. Menjalankan perhitungan otomatis `StudentGradeRepository.autoCalculate` untuk memperbarui `student_grades`, sehingga hasil penilaian langsung tampil di halaman **Nilai Siswa** tanpa perlu klik **Tambah Nilai** manual.

## Endpoint API

### 1. Daftar Pengumpulan Tugas Ujian
- `GET /examinations/:examinationId/tasks/:taskId/submissions?page=1&limit=10&search=&status=`

### 2. Detail Jawaban Siswa per Soal
- `GET /examinations/:examinationId/tasks/:taskId/submissions/:submissionId`

### 3. Pengumpulan Jawaban Siswa & Penilaian Otomatis Awal
- `POST /examinations/:examinationId/tasks/:taskId/submissions`
```json
{
  "studentId": "uuid-siswa",
  "answers": [
    { "questionId": "uuid-soal-pg", "selectedOptionIds": ["uuid-opsi"] },
    { "questionId": "uuid-soal-esai", "textAnswer": "Jawaban esai siswa" }
  ]
}
```

### 4. Penilaian Manual Soal Esai & Sinkronisasi Nilai Siswa
- `PATCH /examinations/:examinationId/tasks/:taskId/submissions/:submissionId/grade`
```json
{
  "grades": [
    {
      "questionId": "uuid-soal-esai",
      "earnedPoints": 70,
      "graderNotes": "Penjelasan lengkap"
    }
  ],
  "feedback": "Bagus, pertahankan"
}
```
**Response (`200 OK`):**
```json
{
  "status": "success",
  "code": 200,
  "message": "Penilaian esai berhasil disimpan.",
  "data": {
    "submission": {
      "id": "uuid-submission",
      "status": "graded",
      "autoScore": 20,
      "manualScore": 70,
      "totalScore": 90,
      "maxScore": 100,
      "percentageScore": 90
    },
    "syncedToStudentGrades": true
  }
}
```

## Database Migration
- [migration.sql](file:///c:/Users/T14s%20G1%20AMD%20R7%20VGA/.ms-ad/-sa-lms/packages/shared/src/prisma/migrations/20261215000000_create_examination_task_submissions_and_answers/migration.sql) menambahkan tabel `examination_task_submissions` dan `examination_task_answers` beserta enum `ExaminationTaskSubmissionStatus`.
