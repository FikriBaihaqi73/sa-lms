import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export const CreateClassAnnouncementSchema = z.object({
  classId: z.uuid().describe("ID kelas tujuan pengumuman"),
  title: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe("Judul pengumuman, maksimal 200 karakter"),
  content: z.string().optional().describe("Announcement content"),
});

export const UpdateClassAnnouncementSchema = z.object({
  classId: z.uuid().optional().describe("ID kelas tujuan pengumuman"),
  title: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .optional()
    .describe("Judul pengumuman, maksimal 200 karakter"),
  content: z.string().optional().describe("Announcement content"),
});

export const ClassAnnouncementSearchSchema = z.object({
  search: z.string().optional().describe("Search keyword for title or content"),
  classId: z.uuid().optional().describe("Filter berdasarkan kelas"),
  page: z.coerce.number().int().min(1).optional().describe("Nomor halaman"),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .describe("Jumlah item per halaman"),
});

export class CreateClassAnnouncementDto extends createZodDto(
  CreateClassAnnouncementSchema,
) {}

export class UpdateClassAnnouncementDto extends createZodDto(
  UpdateClassAnnouncementSchema,
) {}

export class ClassAnnouncementSearchDto extends createZodDto(
  ClassAnnouncementSearchSchema,
) {}
