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

const questionBaseShape = {
  prompt: z
    .string()
    .trim()
    .min(1, "Pertanyaan wajib diisi.")
    .max(1000, "Pertanyaan maksimal 1000 karakter.")
    .describe("Isi pertanyaan tugas ujian"),
  description: z
    .string()
    .trim()
    .max(2000, "Deskripsi pertanyaan maksimal 2000 karakter.")
    .optional()
    .nullable()
    .describe("Deskripsi tambahan pertanyaan"),
  isRequired: z
    .boolean()
    .default(false)
    .describe("Apakah pertanyaan wajib dijawab"),
  points: z
    .number()
    .min(0, "Poin soal tidak boleh negatif.")
    .max(1000, "Poin soal maksimal 1000.")
    .default(0)
    .describe("Bobot poin soal untuk penilaian"),
};

const optionSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Label pilihan wajib diisi.")
    .max(500, "Label pilihan maksimal 500 karakter.")
    .describe("Label pilihan jawaban"),
  isCorrect: z
    .boolean()
    .default(false)
    .describe("Apakah pilihan ini merupakan kunci jawaban yang benar"),
});

const choiceQuestionSchema = z
  .object({
    ...questionBaseShape,
    questionType: z
      .enum(["multiple_choice", "checkbox"])
      .describe("Tipe pertanyaan pilihan"),
    allowOther: z.boolean().default(false).describe("Izinkan pilihan Lainnya"),
    options: z
      .array(optionSchema)
      .min(1, "Minimal satu pilihan harus diisi.")
      .max(20, "Maksimal 20 pilihan dapat diisi."),
  })
  .superRefine((question, context) => {
    const normalizedLabels = question.options.map((option) =>
      option.label.trim().toLocaleLowerCase(),
    );
    if (new Set(normalizedLabels).size !== normalizedLabels.length) {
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
        message: "Soal pilihan ganda hanya dapat memiliki satu kunci jawaban.",
      });
    }
  });

const textQuestionSchema = z
  .object({
    ...questionBaseShape,
    questionType: z
      .enum(["short_answer", "paragraph"])
      .describe("Tipe pertanyaan berbasis teks"),
    allowOther: z
      .literal(false)
      .default(false)
      .describe("Tipe teks tidak mendukung pilihan Lainnya"),
    options: z
      .tuple([])
      .optional()
      .describe("Tipe teks tidak memiliki pilihan jawaban"),
  })
  .strict();

export const examinationTaskQuestionSchema = z.discriminatedUnion(
  "questionType",
  [choiceQuestionSchema, textQuestionSchema],
);

export type ExaminationTaskQuestionInput = z.infer<
  typeof examinationTaskQuestionSchema
>;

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
  questions: z
    .array(examinationTaskQuestionSchema)
    .max(100, "Maksimal 100 pertanyaan dapat ditambahkan.")
    .optional()
    .describe("Daftar pertanyaan tugas ujian sesuai urutan form"),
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

export const examinationTaskAnswerItemSchema = z.object({
  questionId: z
    .string()
    .uuid("ID pertanyaan tidak valid.")
    .describe("ID pertanyaan yang dijawab"),
  selectedOptionIds: z
    .array(z.string().uuid("ID pilihan tidak valid."))
    .default([])
    .describe("Daftar ID opsi yang dipilih siswa"),
  textAnswer: z
    .string()
    .optional()
    .nullable()
    .describe("Jawaban teks untuk soal isian atau paragraf"),
});

export const autoGradeExaminationTaskSchema = z.object({
  studentId: z
    .string()
    .uuid("ID siswa tidak valid.")
    .optional()
    .describe(
      "ID siswa jika hasil penilaian otomatis ingin disimpan ke nilai ujian",
    ),
  answers: z
    .array(examinationTaskAnswerItemSchema)
    .default([])
    .describe("Daftar jawaban siswa untuk setiap soal pada tugas ujian"),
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
export class AutoGradeExaminationTaskDto extends createZodDto(
  autoGradeExaminationTaskSchema,
) {}
