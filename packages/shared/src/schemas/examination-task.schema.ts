import { createZodDto } from "nestjs-zod/dto";
import { z } from "zod";

const isoDateTimeSchema = z
  .string()
  .datetime({ message: "Tanggal harus berupa ISO 8601 yang valid." });

const maximumScoreSchema = z
  .number()
  .min(0, "Nilai maksimum tidak boleh negatif.")
  .max(1000, "Nilai maksimum tidak boleh lebih dari 1000.")
  .describe("Bobot nilai maksimum tugas ujian");

const durationMinutesSchema = z
  .number()
  .int("Durasi harus berupa bilangan bulat.")
  .min(1, "Durasi minimal 1 menit.")
  .max(2_147_483_647, "Durasi melebihi batas teknis.")
  .describe("Durasi pengerjaan tugas ujian dalam menit");

export const createExaminationTaskSchema = z.object({
  examinationId: z
    .string()
    .uuid("ID ujian tidak valid.")
    .optional()
    .describe("ID ujian yang terkait dengan tugas ini"),
  assignmentTypeId: z
    .string()
    .uuid("Jenis tugas tidak valid.")
    .optional()
    .nullable()
    .describe("ID jenis tugas dari master Jenis Tugas"),
  title: z
    .string()
    .trim()
    .min(3, "Judul tugas ujian minimal 3 karakter.")
    .max(255, "Judul tugas ujian maksimal 255 karakter.")
    .describe("Judul tugas ujian"),
  instructions: z
    .string()
    .optional()
    .nullable()
    .describe("Instruksi pengerjaan atau deskripsi soal"),
  fileId: z
    .string()
    .uuid("Berkas lampiran tidak valid.")
    .optional()
    .nullable()
    .describe("ID berkas lampiran soal ujian"),
  scheduledAt: isoDateTimeSchema
    .optional()
    .nullable()
    .describe("Tanggal dan jam pelaksanaan tugas ujian dalam format ISO 8601"),
  dueDate: isoDateTimeSchema
    .optional()
    .nullable()
    .describe("Tenggat waktu pengumpulan tugas ujian dalam format ISO 8601"),
  durationMinutes: durationMinutesSchema.optional().nullable(),
  maximumScore: maximumScoreSchema.optional().nullable(),
  isPublished: z
    .boolean()
    .default(false)
    .describe("Status publikasi tugas ujian (true = Publik, false = Draft)"),
});

export const updateExaminationTaskSchema = createExaminationTaskSchema
  .omit({ examinationId: true })
  .partial();

export const toggleExaminationTaskPublishSchema = z.object({
  isPublished: z.boolean().describe("Status publikasi baru untuk tugas ujian"),
});

export const examinationTaskQuerySchema = z.object({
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
    .describe("Pencarian judul atau instruksi tugas ujian"),
  isPublished: z
    .preprocess((value) => {
      if (value === "true" || value === true) return true;
      if (value === "false" || value === false) return false;
      return value;
    }, z.boolean().optional())
    .describe("Filter status publikasi (true = Publik, false = Draft)"),
  assignmentTypeId: z
    .string()
    .uuid("Jenis tugas tidak valid.")
    .optional()
    .describe("Filter berdasarkan jenis tugas"),
});

export class CreateExaminationTaskDto extends createZodDto(
  createExaminationTaskSchema,
) {}
export class UpdateExaminationTaskDto extends createZodDto(
  updateExaminationTaskSchema,
) {}
export class ToggleExaminationTaskPublishDto extends createZodDto(
  toggleExaminationTaskPublishSchema,
) {}
export class ExaminationTaskQueryDto extends createZodDto(
  examinationTaskQuerySchema,
) {}
