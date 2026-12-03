# Implementasi Halaman Tambah Modul dengan Editor Quill (0260)

Dokumen ini menjelaskan implementasi halaman **Tambah Modul Pembelajaran** khusus Admin Institusi (`0260feat/create-module-quill-editorin-in-modules`).

---

## 1. Ringkasan Fitur & Rute
- **Rute Baru**: `/modules/create` ([create.tsx](file:///c:/Users/T14s%20G1%20AMD%20R7%20VGA/.ms-ad/-sa-lms/apps/web/src/routes/_settings/modules/create.tsx)), dilindungi prefix `/modules` pada `INSTITUTION_ADMIN_ONLY_PREFIXES` (hanya role `admin`).
- **Alur Terhubung**:
  - Tombol **Tambah Modul** / **Buat Modul Pertama** pada `/modules` (`ModulesPage`) mengarahkan admin ke `/modules/create`.
  - Setelah berhasil menyimpan (`POST /modules`) atau menekan **Batal** / **Kembali ke Daftar Modul**, pengguna diarahkan kembali ke `/modules`.
- **Desain 2 Kolom Boxy & Netral Lembut**:
  - **Kolom Kiri (`lg:col-span-8`)**:
    - Input **Judul Modul** (maks. 200 karakter, penghitung karakter, validasi wajib isi).
    - **Quill Editor** (`QuillEditor`) dengan tema Snow yang disesuaikan palet netral lembut (light & dark mode), indikator **Readstate** (`Readstate: Kosong` / `Readstate: Terisi`), tombol toggle **Pratinjau Read-Only** (`quill.enable(!readOnly)`), telemetri jumlah kata, karakter, estimasi waktu baca, serta validasi konten kosong berbasis plain-text.
  - **Sidebar Kanan (`lg:col-span-4`)**:
    - **Metadata Modul**: Pilihan **Mata Pelajaran Kelas** (`class_subject_id`), **Urutan Tampil (Bab)** (`display_order`), toggle **Terbitkan Modul** (`is_published`), dan **Kunci Akses Modul** (`is_locked`).
    - **Ringkasan Readstate & Aksi**: Status konten siap/kosong dan tombol **Simpan Modul** / **Batal**.

---

## 2. Endpoint API Terkait
- `GET /class-subjects?page=1&limit=100` — Memuat opsi mata pelajaran kelas untuk dropdown metadata.
- `POST /modules` — Menyimpan modul baru dengan payload:
  ```json
  {
    "title": "IPA Bab 1: Ekosistem",
    "class_subject_id": "uuid-class-subject",
    "description": "<p>Pembahasan komponen biotik dan abiotik.</p>",
    "display_order": 1,
    "is_published": true,
    "is_locked": false
  }
  ```
- Pada `ModuleCard`, deskripsi HTML yang tersimpan dari Quill dibersihkan melalui `stripHtmlTags()` sehingga pratinjau kartu tetap rapi tanpa tag HTML mentah.
