import { z } from "zod";
export const examinationTypeFormSchema = z.object({
	name: z
		.string()
		.trim()
		.min(1, "Nama jenis ujian wajib diisi.")
		.max(100, "Nama jenis ujian maksimal 100 karakter."),
	description: z.string().trim().optional(),
});
export type ExaminationTypeFormValues = z.infer<
	typeof examinationTypeFormSchema
>;
export const optionalExaminationTypeId = z
	.string()
	.uuid("Jenis ujian tidak valid.")
	.or(z.literal(""))
	.optional();
