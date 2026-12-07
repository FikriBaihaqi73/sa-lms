import { createZodDto } from "nestjs-zod/dto";
import { z } from "zod";

export const CreateStudentGradeSchema = z.object({
  studentId: z
    .string()
    .uuid("studentId harus berupa UUID yang valid.")
    .describe("ID siswa"),
  classSubjectId: z
    .string()
    .uuid("classSubjectId harus berupa UUID yang valid.")
    .describe("ID mata pelajaran kelas"),
  academicYearId: z
    .string()
    .uuid("academicYearId harus berupa UUID yang valid.")
    .describe("ID tahun ajaran"),
  assignmentScore: z
    .number()
    .min(0, "assignmentScore minimal 0.")
    .max(100, "assignmentScore maksimal 100.")
    .refine(
      (value) => Number.isInteger(value * 100),
      "assignmentScore maksimal 2 angka desimal.",
    )
    .nullable()
    .optional()
    .describe("Nilai tugas"),
  quizScore: z
    .number()
    .min(0, "quizScore minimal 0.")
    .max(100, "quizScore maksimal 100.")
    .refine(
      (value) => Number.isInteger(value * 100),
      "quizScore maksimal 2 angka desimal.",
    )
    .nullable()
    .optional()
    .describe("Nilai kuis"),
  midExamScore: z
    .number()
    .min(0, "midExamScore minimal 0.")
    .max(100, "midExamScore maksimal 100.")
    .refine(
      (value) => Number.isInteger(value * 100),
      "midExamScore maksimal 2 angka desimal.",
    )
    .nullable()
    .optional()
    .describe("Nilai UTS"),
  finalExamScore: z
    .number()
    .min(0, "finalExamScore minimal 0.")
    .max(100, "finalExamScore maksimal 100.")
    .refine(
      (value) => Number.isInteger(value * 100),
      "finalExamScore maksimal 2 angka desimal.",
    )
    .nullable()
    .optional()
    .describe("Nilai UAS"),
  finalScore: z
    .number()
    .min(0, "finalScore minimal 0.")
    .max(100, "finalScore maksimal 100.")
    .refine(
      (value) => Number.isInteger(value * 100),
      "finalScore maksimal 2 angka desimal.",
    )
    .nullable()
    .optional()
    .describe("Nilai akhir manual"),
  gradeId: z
    .string()
    .uuid("gradeId harus berupa UUID yang valid.")
    .nullable()
    .optional()
    .describe("ID huruf mutu"),
  remarks: z.string().nullable().optional().describe("Catatan nilai"),
});

export const UpdateStudentGradeSchema = CreateStudentGradeSchema.omit({
  studentId: true,
  classSubjectId: true,
  academicYearId: true,
}).partial();

export const StudentGradeQuerySchema = z.object({
  page: z.coerce
    .number()
    .int("Halaman harus berupa bilangan bulat.")
    .min(1, "Halaman minimal 1.")
    .default(1)
    .describe("Nomor halaman"),
  limit: z.coerce
    .number()
    .int("Batas data harus berupa bilangan bulat.")
    .min(1, "Batas data minimal 1.")
    .max(100, "Batas data maksimal 100.")
    .default(10)
    .describe("Jumlah data per halaman"),
  search: z
    .string()
    .optional()
    .describe("Pencarian nama siswa, nomor siswa, kelas, atau mata pelajaran"),
  classSubjectId: z
    .string()
    .uuid("Mata pelajaran kelas tidak valid.")
    .optional()
    .describe("ID mata pelajaran kelas"),
  academicYearId: z
    .string()
    .uuid("Tahun ajaran tidak valid.")
    .optional()
    .describe("ID tahun ajaran"),
  studentId: z
    .string()
    .uuid("Siswa tidak valid.")
    .optional()
    .describe("ID siswa"),
});

export const AutoGradeWeightsSchema = z
  .object({
    assignmentWeight: z
      .number()
      .min(0, "Bobot tugas minimal 0.")
      .max(100, "Bobot tugas maksimal 100.")
      .default(20)
      .describe("Bobot nilai tugas (%)"),
    quizWeight: z
      .number()
      .min(0, "Bobot kuis minimal 0.")
      .max(100, "Bobot kuis maksimal 100.")
      .default(20)
      .describe("Bobot nilai kuis (%)"),
    midExamWeight: z
      .number()
      .min(0, "Bobot UTS minimal 0.")
      .max(100, "Bobot UTS maksimal 100.")
      .default(30)
      .describe("Bobot nilai UTS (%)"),
    finalExamWeight: z
      .number()
      .min(0, "Bobot UAS minimal 0.")
      .max(100, "Bobot UAS maksimal 100.")
      .default(30)
      .describe("Bobot nilai UAS (%)"),
  })
  .refine(
    (w) =>
      Math.abs(
        w.assignmentWeight +
          w.quizWeight +
          w.midExamWeight +
          w.finalExamWeight -
          100,
      ) < 0.01,
    "Total bobot penilaian harus sama dengan 100%.",
  );

export const AutoCalculateStudentGradeSchema = z
  .object({
    classSubjectId: z
      .string()
      .uuid("classSubjectId harus berupa UUID yang valid.")
      .optional()
      .describe("ID mata pelajaran kelas"),
    classSubjectIds: z
      .array(
        z
          .string()
          .uuid("Setiap item classSubjectIds harus berupa UUID yang valid."),
      )
      .min(1, "Minimal satu mata pelajaran kelas harus dipilih.")
      .optional()
      .describe(
        "Daftar ID mata pelajaran kelas untuk menghitung beberapa pelajaran sekaligus",
      ),
    academicYearId: z
      .string()
      .uuid("academicYearId harus berupa UUID yang valid.")
      .optional()
      .describe("ID tahun ajaran (opsional)"),
    studentId: z
      .string()
      .uuid("studentId harus berupa UUID yang valid.")
      .optional()
      .describe("ID siswa tertentu (opsional, kosongkan untuk semua siswa)"),
    dryRun: z
      .boolean()
      .optional()
      .default(false)
      .describe(
        "Jika true, hanya menghitung pratinjau tanpa menyimpan ke database",
      ),
    weights: AutoGradeWeightsSchema.optional().describe(
      "Konfigurasi bobot komponen nilai (%)",
    ),
  })
  .refine(
    (data) =>
      Boolean(data.classSubjectId) ||
      (Array.isArray(data.classSubjectIds) && data.classSubjectIds.length > 0),
    {
      message: "Minimal satu mata pelajaran kelas harus dipilih.",
      path: ["classSubjectId"],
    },
  );

export class CreateStudentGradeDto extends createZodDto(
  CreateStudentGradeSchema,
) {}
export class UpdateStudentGradeDto extends createZodDto(
  UpdateStudentGradeSchema,
) {}
export class StudentGradeQueryDto extends createZodDto(
  StudentGradeQuerySchema,
) {}
export class AutoCalculateStudentGradeDto extends createZodDto(
  AutoCalculateStudentGradeSchema,
) {}
