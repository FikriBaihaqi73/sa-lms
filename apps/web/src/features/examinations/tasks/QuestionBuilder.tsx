import { useState } from "react";
import {
	type Control,
	type FieldErrors,
	type UseFormRegister,
	type UseFormSetValue,
	useFieldArray,
	useWatch,
} from "react-hook-form";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { defaultQuestion, type ExaminationTaskFormValues } from "./form-utils";
import type { ExaminationTaskQuestionType } from "./types";

interface QuestionBuilderProps {
	control: Control<ExaminationTaskFormValues>;
	register: UseFormRegister<ExaminationTaskFormValues>;
	setValue: UseFormSetValue<ExaminationTaskFormValues>;
	errors: FieldErrors<ExaminationTaskFormValues>;
}

const typeLabels: Record<ExaminationTaskQuestionType, string> = {
	multiple_choice: "Pilihan ganda",
	checkbox: "Kotak centang",
	short_answer: "Jawaban singkat",
	paragraph: "Paragraf",
};

function QuestionCard({
	index,
	control,
	register,
	setValue,
	errors,
	onDuplicate,
	onDelete,
	onMove,
	isFirst,
	isLast,
}: QuestionBuilderProps & {
	index: number;
	onDuplicate: () => void;
	onDelete: () => void;
	onMove: (direction: "up" | "down") => void;
	isFirst: boolean;
	isLast: boolean;
}) {
	const question = useWatch({ control, name: `questions.${index}` });
	const {
		fields: optionFields,
		append,
		remove,
	} = useFieldArray({ control, name: `questions.${index}.options` });
	const questionErrors = errors.questions?.[index];
	const isChoice =
		question?.questionType === "multiple_choice" ||
		question?.questionType === "checkbox";

	const changeType = (nextType: ExaminationTaskQuestionType) => {
		setValue(`questions.${index}.questionType`, nextType, {
			shouldDirty: true,
			shouldValidate: true,
		});
		if (nextType === "short_answer" || nextType === "paragraph") {
			setValue(`questions.${index}.options`, [], {
				shouldDirty: true,
				shouldValidate: true,
			});
			setValue(`questions.${index}.allowOther`, false, { shouldDirty: true });
		} else if (optionFields.length < 2) {
			setValue(
				`questions.${index}.options`,
				[{ label: "Opsi 1" }, { label: "Opsi 2" }],
				{ shouldDirty: true, shouldValidate: true },
			);
		}
	};

	return (
		<article
			className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ring-1 ring-blue-100 dark:border-slate-800/80 dark:bg-[#111927] dark:ring-blue-950/50"
			aria-label={`Pertanyaan ${index + 1}`}
		>
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<p className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
						Pertanyaan {index + 1}
					</p>
					<p className="mt-1 text-xs text-slate-500">
						Susun pertanyaan, opsi, dan aturan jawabannya.
					</p>
				</div>
				<div className="flex flex-wrap gap-1">
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => onMove("up")}
						disabled={isFirst}
						aria-label={`Pindahkan pertanyaan ${index + 1} ke atas`}
					>
						↑
					</Button>
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => onMove("down")}
						disabled={isLast}
						aria-label={`Pindahkan pertanyaan ${index + 1} ke bawah`}
					>
						↓
					</Button>
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={onDuplicate}
					>
						Duplikasi
					</Button>
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={onDelete}
						className="text-rose-600"
					>
						Hapus
					</Button>
				</div>
			</div>
			<Input
				aria-label={`Pertanyaan ${index + 1}`}
				placeholder="Pertanyaan"
				{...register(`questions.${index}.prompt`)}
				className="mt-4 h-11 rounded-xl border-0 border-b border-slate-200 bg-transparent px-0 text-lg shadow-none focus-visible:ring-0 dark:border-slate-700"
			/>
			{questionErrors?.prompt && (
				<p role="alert" className="mt-1 text-xs text-rose-600">
					{questionErrors.prompt.message}
				</p>
			)}
			<textarea
				aria-label={`Deskripsi pertanyaan ${index + 1}`}
				placeholder="Deskripsi (opsional)"
				{...register(`questions.${index}.description`)}
				className="mt-3 min-h-16 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0c1322]"
			/>
			{questionErrors?.description && (
				<p role="alert" className="mt-1 text-xs text-rose-600">
					{questionErrors.description.message}
				</p>
			)}

			<div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,220px)_1fr] sm:items-end">
				<label className="text-xs font-medium">
					Tipe soal
					<select
						aria-label={`Tipe pertanyaan ${index + 1}`}
						value={question?.questionType ?? "multiple_choice"}
						onChange={(event) =>
							changeType(event.target.value as ExaminationTaskQuestionType)
						}
						className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0c1322]"
					>
						{Object.entries(typeLabels).map(([value, label]) => (
							<option key={value} value={value}>
								{label}
							</option>
						))}
					</select>
				</label>
				<label
					htmlFor={`required-${index}`}
					className="flex items-center gap-2 text-xs font-medium"
				>
					<Switch
						id={`required-${index}`}
						aria-label={`Wajib dijawab pertanyaan ${index + 1}`}
						checked={question?.isRequired ?? false}
						onCheckedChange={(checked) =>
							setValue(`questions.${index}.isRequired`, checked, {
								shouldDirty: true,
							})
						}
					/>{" "}
					Wajib dijawab
				</label>
			</div>

			{isChoice ? (
				<div className="mt-4 space-y-2">
					<p className="text-xs font-semibold">Pilihan jawaban</p>
					{optionFields.map((field, optionIndex) => (
						<div key={field.id} className="flex items-center gap-2">
							<span className="w-5 text-center text-slate-400">
								{question?.questionType === "checkbox" ? "□" : "○"}
							</span>
							<Input
								aria-label={`Pilihan ${optionIndex + 1} pertanyaan ${index + 1}`}
								{...register(`questions.${index}.options.${optionIndex}.label`)}
								className="h-9 rounded-lg"
							/>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								aria-label={`Hapus pilihan ${optionIndex + 1}`}
								onClick={() => remove(optionIndex)}
								disabled={optionFields.length <= 1}
							>
								×
							</Button>
						</div>
					))}
					{questionErrors?.options && (
						<p role="alert" className="text-xs text-rose-600">
							{typeof questionErrors.options.message === "string"
								? questionErrors.options.message
								: "Periksa pilihan jawaban."}
						</p>
					)}
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => append({ label: `Opsi ${optionFields.length + 1}` })}
						disabled={optionFields.length >= 20}
					>
						Tambah opsi
					</Button>
					<label
						htmlFor={`other-${index}`}
						className="flex items-center gap-2 text-xs"
					>
						<Switch
							id={`other-${index}`}
							aria-label={`Izinkan Lainnya pertanyaan ${index + 1}`}
							checked={question?.allowOther ?? false}
							onCheckedChange={(checked) =>
								setValue(`questions.${index}.allowOther`, checked, {
									shouldDirty: true,
									shouldValidate: true,
								})
							}
						/>{" "}
						Izinkan “Lainnya”
					</label>
				</div>
			) : (
				<div className="mt-4 rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-500 dark:border-slate-700">
					Siswa akan mengisi jawaban berbasis teks.
				</div>
			)}
		</article>
	);
}

export function QuestionBuilder({
	control,
	register,
	setValue,
	errors,
}: QuestionBuilderProps) {
	const { fields, append, remove, move, insert } = useFieldArray({
		control,
		name: "questions",
	});
	const questions = useWatch({ control, name: "questions" });
	const insertQuestion = insert as unknown as (
		index: number,
		value: never,
	) => void;
	const appendQuestion = append as unknown as (value: never) => void;
	const [pendingDelete, setPendingDelete] = useState<number | null>(null);
	const removeQuestion = (index: number) => {
		const question = questions?.[index];
		const hasContent = Boolean(
			question?.prompt?.trim() ||
				question?.description?.trim() ||
				question?.options?.some((option) => option.label.trim()),
		);
		if (hasContent) return setPendingDelete(index);
		remove(index);
	};
	return (
		<section className="space-y-4" aria-label="Pembuat soal">
			<div className="sticky top-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200/80 bg-slate-50/95 p-3 shadow-md backdrop-blur dark:border-blue-900/70 dark:bg-[#0e1728]/95">
				<div>
					<h2 className="text-sm font-bold">Soal</h2>
					<p className="mt-1 text-xs text-slate-500">
						Tambahkan sampai 100 soal. Urutan dapat diubah dengan tombol panah.
					</p>
				</div>
				<Button
					type="button"
					onClick={() => appendQuestion(defaultQuestion() as never)}
					className="shadow-sm"
				>
					Tambah soal
				</Button>
			</div>
			{fields.length === 0 ? (
				<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-[#111927]">
					Belum ada soal. Tambahkan soal pertama untuk memulai.
				</div>
			) : (
				fields.map((field, index) => (
					<QuestionCard
						key={field.id}
						index={index}
						control={control}
						register={register}
						setValue={setValue}
						errors={errors}
						isFirst={index === 0}
						isLast={index === fields.length - 1}
						onMove={(direction) =>
							move(index, direction === "up" ? index - 1 : index + 1)
						}
						onDuplicate={() =>
							insertQuestion(
								index + 1,
								(questions?.[index] ?? defaultQuestion()) as never,
							)
						}
						onDelete={() => removeQuestion(index)}
					/>
				))
			)}
			{fields.length > 0 ? (
				<p className="sr-only" aria-live="polite">
					{fields.length} soal tersimpan
				</p>
			) : null}
			<AlertDialog
				open={pendingDelete !== null}
				onOpenChange={(open) => {
					if (!open) setPendingDelete(null);
				}}
			>
				<AlertDialogContent className="w-[calc(100%-2rem)] rounded-2xl">
					<AlertDialogHeader>
						<AlertDialogTitle>Hapus pertanyaan ini?</AlertDialogTitle>
						<AlertDialogDescription>
							Pertanyaan dan semua pilihan jawabannya akan dihapus dari tugas
							ujian.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Batal</AlertDialogCancel>
						<AlertDialogAction
							className="bg-rose-600 text-white hover:bg-rose-700"
							onClick={() => {
								if (pendingDelete !== null) remove(pendingDelete);
							}}
						>
							Hapus pertanyaan
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</section>
	);
}
