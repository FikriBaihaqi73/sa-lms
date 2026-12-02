# Implementasi Penggabungan Halaman Nilai Ujian (0254 - Merge Exam Score Page Admin)

Dokumen ini menjelaskan perubahan penggabungan halaman **Nilai Ujian (`Examination Scores`)** untuk peran **Admin Institusi** sesuai task `0254/merge-exam-score-page(admin)`.

---

## 1. Tujuan & Perubahan Utama

Sebelumnya, halaman Nilai Ujian (`/examination-scores`) memisahkan alur pemilihan ujian melalui kartu selector ujian (`ExaminationCardSelector`) yang terikat pada satu kelas pertama secara default, sehingga daftar siswa dan nilai ujian baru terlihat untuk satu ujian tertentu saja (atau menampilkan pesan kosong bila kelas pertama belum memiliki ujian).

Sekarang halaman Nilai Ujian digabung menjadi **satu halaman utama terpadu**:
- **Tampilan Langsung Saat Dibuka**: Ketika `/examination-scores` dibuka, sistem langsung memuat seluruh ujian yang terdaftar (default mengikuti Tahun Ajaran aktif), seluruh siswa peserta di kelas terkait, serta seluruh data nilai ujian masing-masing dalam satu tabel utama.
- **Filter Terpadu Satu Baris**:
  - Pencarian (`Cari nama siswa, NIS, atau mata ujian...`)
  - Tahun Ajaran (`Semua Tahun Ajaran` atau tahun spesifik, default tahun ajaran aktif)
  - Kelas (`Semua Kelas` secara default, atau pilih kelas spesifik)
  - Mata Ujian (`Semua Ujian` secara default, menggantikan selector kartu terpisah)
  - Status Nilai (`Semua Status`, `Sudah Dinilai`, `Belum Dinilai`)
  - Tombol Reset Filter
- **Kolom Ujian & Mata Pelajaran di Tabel Utama**: Setiap baris tabel langsung menampilkan identitas siswa, judul ujian + jenis ujian + mata pelajaran + kelas, skor numerik, predikat dinamis (`/grades`), catatan penguji, penilai & waktu penilaian, serta aksi (`Audit`, `Edit Nilai`, `Input Nilai`), dilengkapi pagination (`10 / 25 / 50 / 100` baris per halaman).
- **Modal Input / Koreksi Nilai Kontekstual**:
  - Tombol **Input / Koreksi Nilai** di kanan atas selalu aktif dan dapat diklik (menampilkan panduan informatif bila belum ada ujian terdaftar).
  - Jika dibuka dari baris tabel (`Input Nilai` / `Edit Nilai`), siswa dan ujian langsung terisi dan terkunci.
  - Jika dibuka dari tombol header (`Input / Koreksi Nilai`), admin dapat memilih Mata Ujian lalu memilih Siswa peserta ujian tersebut (skor & catatan otomatis terisi bila siswa sudah memiliki nilai pada ujian tersebut).
- **Header Ringkas**: Tanpa tombol Ekspor pada halaman utama sehingga fokus pada pengelolaan peserta dan nilai ujian.

---

## 2. Endpoints API yang Digunakan

Semua endpoint memerlukan header `Authorization: Bearer <jwt-token>`.

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/academic-years?limit=100` | Mengambil daftar tahun ajaran |
| `GET` | `/classes?academicYearId=...&limit=100` | Mengambil daftar kelas sesuai tahun ajaran |
| `GET` | `/examinations?page=1&limit=100` | Mengambil seluruh daftar ujian institusi |
| `GET` | `/class-students?classId=...&page=1&limit=100` | Mengambil daftar siswa peserta pada kelas ujian |
| `GET` | `/examination-scores` | Mengambil seluruh data nilai ujian (disertai relasi `examination.classSubject`, `student`, `grader`, dan scoped per institusi user) |
| `GET` | `/grades` | Mengambil master Standar Penilaian untuk konversi predikat |
| `POST` | `/examination-scores` | Menyimpan nilai ujian baru (`examinationId`, `studentId`, `score`, `notes`) |
| `PATCH` | `/examination-scores/:id` | Memperbarui nilai ujian yang sudah ada |

### Contoh Response `GET /examination-scores` (200 OK):
```json
{
  "status": "success",
  "code": 200,
  "message": "Examination scores retrieved successfully",
  "data": [
    {
      "id": "sc-1",
      "examinationId": "exam-1",
      "studentId": "stu-1",
      "score": 92.5,
      "notes": "Pemahaman arsitektur sangat mendalam",
      "gradedBy": "user-1",
      "gradedAt": "2026-11-18T09:00:00.000Z",
      "grader": {
        "id": "user-1",
        "email": "grader@school.ac.id",
        "profile": { "id": "p-1", "fullName": "Dosen Penguji Utama" }
      },
      "student": {
        "id": "stu-1",
        "studentNumber": "101",
        "profile": { "id": "p-2", "fullName": "Budi Santoso" }
      },
      "examination": {
        "id": "exam-1",
        "title": "Ujian Akhir Semester (UAS)",
        "examinationDate": "2026-11-20T08:00:00.000Z",
        "maximumScore": 100,
        "assignmentType": { "id": "at-1", "name": "Ujian Utama" },
        "classSubject": {
          "id": "cs-1",
          "class": { "id": "cls-1", "name": "Kelas Informatika A", "institution_id": "inst-1" },
          "subject": { "id": "sub-1", "name": "Pemrograman Web" },
          "academic_year": { "id": "ay-1", "academic_year": "2026/2027" }
        }
      }
    }
  ]
}
```

### Contoh Error Validasi (`400 Bad Request` / `409 Conflict`):
```json
{
  "status": "error",
  "code": 409,
  "message": "Examination score already exists for this examination and student"
}
```

---

## 3. Alur Frontend & Penggabungan Data

1. Memuat tahun ajaran dan otomatis memilih tahun ajaran aktif (user dapat mengubah ke `Semua Tahun Ajaran`).
2. Memuat seluruh ujian (`useExaminations`) dan seluruh nilai ujian (`useAllExaminationScores`).
3. Menentukan daftar kelas unik dari ujian yang tersedia, lalu memuat daftar siswa per kelas (`useMultiClassStudents`).
4. Menggabungkan setiap siswa kelas peserta ujian dengan record skor yang sesuai berdasarkan kunci gabungan `${examinationId}::${studentId}` (serta menyertakan skor eksisting apabila ada siswa dengan skor yang belum tercantum di daftar kelas).
5. Menampilkan hasil penggabungan secara langsung pada tabel utama beserta statistik ringkas, filter instan, pagination, dialog input/edit, dan dialog audit.
