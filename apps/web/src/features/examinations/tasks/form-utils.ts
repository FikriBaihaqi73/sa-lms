import { z } from "zod";
import {
	combineExaminationDateTime,
	splitExaminationDateTime,
} from "../utils/examination-date-time";
import type { ExaminationTaskFile, ExaminationTaskInput } from "./types";

export { combineExaminationDateTime, splitExaminationDateTime };

export const ALLOWED_FILE_EXTENSIONS = new Set([
	".pdf",
	".doc",
	".docx",
	".xls",
	".xlsx",
	".zip",
	".png",
	".jpg",
	".jpeg",
]);

export const MAX_TASK_FILE_BYTES = 10 * 1024 * 1024;

export const examinationTaskFormSchema = z
	.object({
		title: z
			.string()
			.trim()
			.min(3, "Judul tugas ujian minimal 3 karakter.")
			.max(255, "Judul tugas ujian maksimal 255 karakter."),
		assignmentTypeId: z
			.string()
			.uuid("Jenis tugas tidak valid.")
			.optional()
			.or(z.literal("")),
		instructions: z.string().optional(),
		scheduledDate: z.string().optional(),
		scheduledTime: z.string().optional(),
		durationMinutes: z
			.number()
			.int("Durasi harus berupa bilangan bulat.")
			.min(1, "Durasi minimal 1 menit.")
			.max(2147483647, "Durasi melebihi batas teknis.")
			.optional(),
		maximumScore: z
			.number()
			.min(0, "Nilai maksimum tidak boleh negatif.")
			.max(1000, "Nilai maksimum tidak boleh lebih dari 1000.")
			.optional(),
		isPublished: z.boolean(),
	})
	.refine((data) => !(data.scheduledDate && !data.scheduledTime), {
		message: "Jam pelaksanaan wajib diisi jika tanggal dipilih.",
		path: ["scheduledTime"],
	})
	.refine((data) => !(!data.scheduledDate && data.scheduledTime), {
		message: "Tanggal pelaksanaan wajib diisi jika jam dipilih.",
		path: ["scheduledDate"],
	});

export type ExaminationTaskFormValues = z.infer<
	typeof examinationTaskFormSchema
>;

export const examinationTaskDefaultValues: ExaminationTaskFormValues = {
	title: "",
	assignmentTypeId: "",
	instructions: "",
	scheduledDate: "",
	scheduledTime: "",
	durationMinutes: undefined,
	maximumScore: undefined,
	isPublished: false,
};

export function formatBytes(size: number | null | undefined): string {
	if (!size || size <= 0) return "";
	if (size < 1024) return `${size} B`;
	if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
	return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateTaskFile(file: File): string | null {
	const dotIndex = file.name.lastIndexOf(".");
	const extension =
		dotIndex >= 0 ? file.name.slice(dotIndex).toLowerCase() : "";
	if (!ALLOWED_FILE_EXTENSIONS.has(extension)) {
		return "Format berkas tidak didukung. Gunakan PDF, DOC/DOCX, XLS/XLSX, ZIP, PNG, atau JPG.";
	}
	if (file.size > MAX_TASK_FILE_BYTES) {
		return "Ukuran berkas melebihi batas maksimal 10 MB.";
	}
	return null;
}

export function buildExaminationTaskPayload(
	values: ExaminationTaskFormValues,
	attachedFile: ExaminationTaskFile | null,
): ExaminationTaskInput {
	const scheduledAt =
		values.scheduledDate && values.scheduledTime
			? combineExaminationDateTime(values.scheduledDate, values.scheduledTime)
			: null;

	return {
		title: values.title.trim(),
		assignmentTypeId: values.assignmentTypeId || null,
		instructions: values.instructions?.trim() || null,
		fileId: attachedFile?.id ?? null,
		scheduledAt: scheduledAt ?? null,
		durationMinutes:
			values.durationMinutes !== undefined ? values.durationMinutes : null,
		maximumScore:
			values.maximumScore !== undefined ? values.maximumScore : null,
		isPublished: values.isPublished,
	};
}

