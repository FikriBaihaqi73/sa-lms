import { z } from "zod";

export const notificationFormSchema = z.object({
	userIds: z
		.array(z.string().uuid("ID pengguna tidak valid."))
		.min(1, "Pilih minimal satu penerima notifikasi."),
	title: z
		.string()
		.trim()
		.min(1, "Judul notifikasi wajib diisi.")
		.max(255, "Judul notifikasi maksimal 255 karakter."),
	message: z.string().trim().optional(),
	isRead: z.boolean().optional(),
});

export type NotificationFormValues = z.infer<typeof notificationFormSchema>;
