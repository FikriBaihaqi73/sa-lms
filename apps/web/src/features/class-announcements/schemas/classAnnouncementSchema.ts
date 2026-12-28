import { z } from "zod";

export const classAnnouncementSchema = z.object({
  classId: z.string().uuid("Pilih kelas pengumuman"),
  title: z.string().trim().min(1, "Judul wajib diisi").max(200, "Judul maksimal 200 karakter"),
  content: z.string().optional(),
});

export type ClassAnnouncementFormValues = z.infer<typeof classAnnouncementSchema>;
