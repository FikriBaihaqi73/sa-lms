import { createZodDto } from "nestjs-zod/dto";
import { z } from "zod";

export const CreateExaminationScoreSchema = z.object({
  examinationId: z
    .string()
    .uuid("Invalid examination ID format")
    .describe("ID of the examination"),
  studentId: z
    .string()
    .uuid("Invalid student ID format")
    .describe("ID of the student"),
  score: z
    .number()
    .min(0, "Score must be at least 0")
    .max(100, "Score must not exceed 100")
    .optional()
    .describe("Score achieved by the student"),
  notes: z
    .string()
    .max(1000, "Catatan maksimal 1000 karakter")
    .optional()
    .describe("Additional notes about the examination score"),
});

export const UpdateExaminationScoreSchema = CreateExaminationScoreSchema.pick({
  score: true,
  notes: true,
}).partial();

export class CreateExaminationScoreDto extends createZodDto(
  CreateExaminationScoreSchema,
) {}
export class UpdateExaminationScoreDto extends createZodDto(
  UpdateExaminationScoreSchema,
) {}

export const ExaminationScoreSummaryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).describe("Nomor halaman"),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10)
    .describe("Jumlah ujian per halaman"),
  search: z
    .string()
    .trim()
    .optional()
    .describe("Pencarian judul, mata pelajaran, atau kelas"),
  academicYearId: z.string().uuid().optional().describe("Filter tahun ajaran"),
  classId: z.string().uuid().optional().describe("Filter kelas"),
  subjectId: z.string().uuid().optional().describe("Filter mata pelajaran"),
  status: z
    .enum(["all", "complete", "incomplete", "empty"])
    .default("all")
    .describe("Status progres penilaian"),
});

export const ExaminationScoreParticipantQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).describe("Nomor halaman"),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10)
    .describe("Jumlah peserta per halaman"),
  search: z.string().trim().optional().describe("Pencarian nama atau NIS"),
  status: z
    .enum(["all", "graded", "ungraded"])
    .default("all")
    .describe("Status nilai peserta"),
});

export class ExaminationScoreSummaryQueryDto extends createZodDto(
  ExaminationScoreSummaryQuerySchema,
) {}

export class ExaminationScoreParticipantQueryDto extends createZodDto(
  ExaminationScoreParticipantQuerySchema,
) {}
