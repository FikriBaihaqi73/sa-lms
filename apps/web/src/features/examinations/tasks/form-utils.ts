import { z } from "zod";
import { optionalExaminationTypeId } from "@/features/examination-types/schemas";
import {
	combineExaminationDateTime,
	splitExaminationDateTime,
} from "../utils/examination-date-time";
import type {
	ExaminationTaskFile,
	ExaminationTaskInput,
	ExaminationTaskQuestion,
	ExaminationTaskQuestionOption,
	ExaminationTaskQuestionType,
} from "./types";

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

const questionOptionSchema = z.object({
	label: z
		.string()
		.trim()
		.min(1, "Label pilihan wajib diisi.")
		.max(500, "Label pilihan maksimal 500 karakter."),
	isCorrect: z.boolean().default(false),
});

const questionBaseSchema = {
	prompt: z
		.string()
		.trim()
		.min(1, "Pertanyaan wajib diisi.")
		.max(1000, "Pertanyaan maksimal 1000 karakter."),
	description: z
		.string()
		.max(2000, "Deskripsi pertanyaan maksimal 2000 karakter.")
		.optional(),
	isRequired: z.boolean(),
	points: z
		.number()
		.min(0, "Poin soal tidak boleh negatif.")
		.max(1000, "Poin soal maksimal 1000.")
		.default(0),
};

const choiceQuestionFormSchema = z
	.object({
		...questionBaseSchema,
		questionType: z.enum(["multiple_choice", "checkbox"]),
		allowOther: z.boolean(),
		options: z
			.array(questionOptionSchema)
			.min(1, "Minimal satu pilihan harus diisi.")
			.max(20, "Maksimal 20 pilihan dapat diisi."),
	})
	.superRefine((question, context) => {
		const labels = question.options.map((option) =>
			option.label.trim().toLocaleLowerCase(),
		);
		if (new Set(labels).size !== labels.length) {
			context.addIssue({
				code: "custom",
				path: ["options"],
				message: "Label pilihan tidak boleh duplikat.",
			});
		}
		if (question.options.length + (question.allowOther ? 1 : 0) < 2) {
			context.addIssue({
				code: "custom",
				path: ["options"],
				message: "Minimal dua pilihan harus tersedia.",
			});
		}
		if (
			question.questionType === "multiple_choice" &&
			question.options.filter((option) => option.isCorrect).length > 1
		) {
			context.addIssue({
				code: "custom",
				path: ["options"],
				message:
					"Soal pilihan ganda hanya dapat memiliki satu kunci jawaban.",
			});
		}
	});

const textQuestionFormSchema = z.object({
	...questionBaseSchema,
	questionType: z.enum(["short_answer", "paragraph"]),
	allowOther: z.literal(false),
	options: z.array(questionOptionSchema).max(0),
});

export const examinationTaskQuestionFormSchema = z.discriminatedUnion(
	"questionType",
	[choiceQuestionFormSchema, textQuestionFormSchema],
);

export const examinationTaskFormSchema = z
	.object({
		title: z
			.string()
			.trim()
			.min(3, "Judul tugas ujian minimal 3 karakter.")
			.max(255, "Judul tugas ujian maksimal 255 karakter."),
		examinationTypeId: optionalExaminationTypeId,
		instructions: z.string().optional(),
		scheduledDate: z.string().optional(),
		scheduledTime: z.string().optional(),
		durationMinutes: z
			.number()
			.int("Durasi harus berupa bilangan bulat.")
			.min(1, "Durasi minimal 1 menit.")
			.max(2147483647, "Durasi melebihi batas teknis.")
			.optional(),
		isPublished: z.boolean(),
		questions: z
			.array(examinationTaskQuestionFormSchema)
			.max(100, "Maksimal 100 pertanyaan dapat ditambahkan.")
			.default([]),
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
	examinationTypeId: "",
	instructions: "",
	scheduledDate: "",
	scheduledTime: "",
	durationMinutes: undefined,
	isPublished: false,
	questions: [],
};

export const defaultQuestion = (): ExaminationTaskQuestion => ({
	questionType: "multiple_choice",
	prompt: "",
	description: "",
	isRequired: false,
	allowOther: false,
	points: 0,
	options: [
		{ label: "Opsi 1", isCorrect: false },
		{ label: "Opsi 2", isCorrect: false },
	],
});

export function calculateTotalQuestionPoints(
	questions: Array<{ points?: number | null | undefined }> | undefined,
): number {
	if (!questions || questions.length === 0) return 0;
	const sum = questions.reduce((acc, q) => acc + (Number(q.points) || 0), 0);
	return Math.round(sum * 100) / 100;
}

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
	values: Omit<ExaminationTaskFormValues, "questions"> & {
		questions?: ExaminationTaskFormValues["questions"];
	},
	attachedFile: ExaminationTaskFile | null,
	includeQuestions = (values.questions?.length ?? 0) > 0,
): ExaminationTaskInput {
	const scheduledAt =
		values.scheduledDate && values.scheduledTime
			? combineExaminationDateTime(values.scheduledDate, values.scheduledTime)
			: null;

	const totalPoints =
		includeQuestions && (values.questions?.length ?? 0) > 0
			? calculateTotalQuestionPoints(values.questions)
			: null;

	const payload: ExaminationTaskInput = {
		title: values.title.trim(),
		examinationTypeId: values.examinationTypeId || null,
		instructions: values.instructions?.trim() || null,
		fileId: attachedFile?.id ?? null,
		scheduledAt: scheduledAt ?? null,
		durationMinutes:
			values.durationMinutes !== undefined ? values.durationMinutes : null,
		maximumScore: totalPoints,
		isPublished: values.isPublished,
	};
	if (includeQuestions) {
		payload.questions = (values.questions ?? []).map((question) => ({
			questionType: question.questionType as ExaminationTaskQuestionType,
			prompt: question.prompt.trim(),
			description: question.description?.trim() || null,
			isRequired: question.isRequired,
			allowOther: question.allowOther,
			points: Number(question.points ?? 0),
			options: question.options.map(
				(option): ExaminationTaskQuestionOption => ({
					label: option.label.trim(),
					isCorrect: Boolean(option.isCorrect),
				}),
			),
		}));
	}
	return payload;
}
