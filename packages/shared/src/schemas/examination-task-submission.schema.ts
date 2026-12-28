import { createZodDto } from "nestjs-zod/dto";
import { z } from "zod";
import { examinationTaskAnswerItemSchema } from "#schemas/examination-task.schema";

export const submitExaminationTaskSchema = z.object({
  studentId: z
    .string()
    .uuid("ID siswa tidak valid.")
    .describe("ID siswa yang mengumpulkan tugas ujian"),
  answers: z
    .array(examinationTaskAnswerItemSchema)
    .default([])
    .describe("Daftar jawaban siswa untuk setiap soal pada tugas ujian"),
});

export const manualEssayGradeItemSchema = z.object({
  questionId: z
    .string()
    .uuid("ID pertanyaan tidak valid.")
    .describe("ID pertanyaan esai yang dinilai"),
  earnedPoints: z
    .number()
    .min(0, "Poin esai tidak boleh negatif.")
    .max(1000, "Poin esai maksimal 1000.")
    .describe("Poin yang diberikan guru untuk jawaban esai"),
  graderNotes: z
    .string()
    .max(2000, "Catatan penilai maksimal 2000 karakter.")
    .optional()
    .nullable()
    .describe("Catatan tambahan dari guru untuk jawaban esai"),
});

export const gradeExaminationTaskSubmissionSchema = z.object({
  grades: z
    .array(manualEssayGradeItemSchema)
    .min(1, "Minimal satu penilaian soal esai harus disertakan.")
    .describe("Daftar nilai manual per soal esai"),
  feedback: z
    .string()
    .max(2000, "Feedback maksimal 2000 karakter.")
    .optional()
    .nullable()
    .describe("Catatan umum untuk pengumpulan tugas ujian siswa"),
});

export const examinationTaskSubmissionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).describe("Nomor halaman"),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10)
    .describe("Jumlah data per halaman"),
  search: z
    .string()
    .optional()
    .describe("Pencarian berdasarkan nama atau NIS siswa"),
  status: z
    .enum(["in_progress", "pending_manual_grading", "graded"])
    .optional()
    .describe("Filter status penilaian pengumpulan"),
});

export class SubmitExaminationTaskDto extends createZodDto(
  submitExaminationTaskSchema,
) {}

export class GradeExaminationTaskSubmissionDto extends createZodDto(
  gradeExaminationTaskSubmissionSchema,
) {}

export class ExaminationTaskSubmissionQueryDto extends createZodDto(
  examinationTaskSubmissionQuerySchema,
) {}
