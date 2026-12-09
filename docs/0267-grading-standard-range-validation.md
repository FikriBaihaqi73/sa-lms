# 0267 — Validasi Rentang Standar Penilaian

Status keputusan: menunggu konfirmasi mentor. Implementasi memakai aturan bahwa rentang aktif tidak boleh saling tumpang tindih dengan batas inklusif.

## Audit awal

- `Grades.minimumScore` dan `maximumScore` adalah `Decimal(5,2)` nullable. Web menormalkannya menjadi `number | null`.
- `GET /grades` mengambil seluruh predikat aktif tanpa paginasi, sehingga pemeriksaan cepat web memakai daftar lengkap.
- Sebelum perubahan, backend hanya memeriksa keunikan nama dan belum memeriksa `minimumScore <= maximumScore` atau overlap. Web sudah memeriksa urutan min/max.
- Update sebelumnya mengirim min/max yang tersedia dan tidak mempunyai validasi overlap.
- `ApiError` membawa `status` dan `fieldErrors`; validasi 400 dipetakan ke field dialog, sedangkan 409 overlap ditampilkan pada field skor dan notice.
- Resolver `resolveGradeFromScore` memakai `grades.find(...)` dengan rentang inklusif; saat beberapa rentang cocok, item pertama dalam urutan array yang dikembalikan API dipilih. Inilah sebab data overlap dapat membuat hasil ambigu.

## Aturan yang diterapkan

Untuk setiap pasangan predikat aktif, dua rentang `[A.min, A.max]` dan `[B.min, B.max]` tidak boleh memenuhi `A.min <= B.max && B.min <= A.max`. Batas yang bersentuhan juga dianggap overlap. Satu rentang tetap harus memenuhi `min <= max`. Rentang dengan salah satu batas kosong tidak diperiksa overlap.

Pada update, nilai efektif menggabungkan payload dengan nilai tersimpan, baris sendiri dikecualikan, dan predikat soft-deleted diabaikan. Pemeriksaan overlap hanya dilakukan bila min atau max ada di payload; perubahan nama/deskripsi saja pada data lama yang sudah overlap tetap diterima.

## Perubahan

- Shared schema menambahkan refine min/max dengan pesan Indonesia dan path `minimumScore`.
- Repository menambahkan pencarian overlap aktif dengan kondisi `minimumScore <= candidate.max` dan `maximumScore >= candidate.min`.
- Service menerapkan conflict 409 pada create/update tanpa mengubah bentuk respons sukses.
- Web menambahkan utilitas pemeriksaan kandidat dan pasangan overlap, validasi cepat di dialog, pemetaan error server, serta banner untuk data lama yang overlap.
- Data lama tidak dimigrasi atau diubah otomatis.

## API dan integrasi frontend

Endpoint tetap:

- `GET /grades` — mengambil seluruh predikat aktif.
- `POST /grades` — body `{ "grade": "A", "minimumScore": 95, "maximumScore": 100, "description": "Sangat baik" }`.
- `PATCH /grades/:id` — kirim hanya field yang berubah.

Success tetap memakai pola `{ status, message, data, code }`. Urutan min lebih besar dari max menghasilkan 400 dengan error field `minimumScore`. Overlap menghasilkan 409, misalnya: `Rentang nilai 85–100 bertabrakan dengan predikat B (85–100). Rentang antar predikat tidak boleh saling tumpang tindih.`

Frontend memeriksa daftar lengkap sebelum submit sehingga request overlap biasanya tidak dikirim. Error server tetap ditampilkan sebagai fallback otoritatif.

## Batasan dan temuan terpisah

- Tidak ada perubahan Prisma schema, migrasi, atau constraint database. Dua request serentak masih dapat melewati pemeriksaan aplikasi (race condition).
- Tabel grades bersifat global dan tidak memiliki `institution_id`.
- Endpoint `/grades` saat ini diberi role admin, teacher, student, dan guardian; akses ini tidak diubah dalam task ini.
- Resolver huruf mutu tidak diubah. Ia memilih predikat pertama yang cocok berdasarkan urutan array, bukan menyelesaikan konflik rentang.
- Keputusan yang masih menunggu mentor: apakah aturan yang benar memang melarang seluruh overlap atau hanya nilai batas yang sama; apakah batas harus inklusif; dan apakah data lama perlu dimigrasi. Implementasi saat ini mengikuti keputusan sementara: seluruh overlap, inklusif, tanpa migrasi.
