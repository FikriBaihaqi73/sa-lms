import { z } from "zod";

const uuidRegex =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const examinationFormSchema = z
	.object({
		isBulkMode: z.boolean().optional(),
		academicYearId: z.string().optional(),
		classSubjectId: z.string().optional(),
		subjectId: z.string().optional(),
		title: z
			.string()
			.min(1, "Judul ujian wajib diisi.")
			.max(255, "Judul ujian maksimal 255 karakter."),
		description: z.string().optional(),
	})
	.superRefine((values, context) => {
		if (values.isBulkMode) {
			if (!values.subjectId || !uuidRegex.test(values.subjectId)) {
				context.addIssue({
					code: "custom",
					path: ["subjectId"],
					message: "Mata pelajaran wajib dipilih.",
				});
			}
			return;
		}
		if (!values.classSubjectId || !uuidRegex.test(values.classSubjectId)) {
			context.addIssue({
				code: "custom",
				path: ["classSubjectId"],
				message: "Mata pelajaran kelas wajib dipilih.",
			});
		}
	});

export type ExaminationFormValues = z.infer<typeof examinationFormSchema>;
