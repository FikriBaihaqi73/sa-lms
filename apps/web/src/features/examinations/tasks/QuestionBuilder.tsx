import { ArrowDown, ArrowUp, Paperclip, Trash2, Upload, X } from "lucide-react";
import { useRef, type ChangeEvent } from "react";
import {
	useFieldArray,
	useWatch,
	type Control,
	type FieldErrors,
	type UseFormRegister,
	type UseFormSetValue,
} from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
	calculateTotalQuestionPoints,
	defaultQuestion,
	formatBytes,
	type ExaminationTaskFormValues,
} from "./form-utils";
import type { ExaminationTaskFile, ExaminationTaskQuestionType } from "./types";

interface QuestionBuilderProps {
	control: Control<ExaminationTaskFormValues>;
	register: UseFormRegister<ExaminationTaskFormValues>;
	setValue: UseFormSetValue<ExaminationTaskFormValues>;
	errors: FieldErrors<ExaminationTaskFormValues>;
	attachedFile?: ExaminationTaskFile | null;
	isUploadingFile?: boolean;
	onFileChange?: (event: ChangeEvent<HTMLInputElement>) => void;
	onRemoveFile?: () => void;
	onOpenFile?: (file: ExaminationTaskFile) => void;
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
}: Pick<QuestionBuilderProps, "control" | "register" | "setValue" | "errors"> & {
	index: number;
	onDuplicate: () => void;
	onDelete: () => void;
	onMove: (direction: "up" | "down") => void;
	isFirst: boolean;
	isLast: boolean;
}) {
	const question = useWatch({ control, name: `questions.${index}` });
	const { fields: optionFields, append, remove } = useFieldArray({
		control,
		name: `questions.${index}.options`,
	});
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
				[
					{ label: "Opsi 1", isCorrect: false },
					{ label: "Opsi 2", isCorrect: false },
				],
				{ shouldDirty: true, shouldValidate: true },
			);
		} else if (nextType === "multiple_choice") {
			const currentOptions = question?.options ?? [];
			let foundCorrect = false;
			const normalized = currentOptions.map((opt) => {
				if (opt.isCorrect && !foundCorrect) {
					foundCorrect = true;
					return opt;
				}
				return { ...opt, isCorrect: false };
			});
			setValue(`questions.${index}.options`, normalized, {
				shouldDirty: true,
				shouldValidate: true,
			});
		}
	};

	const toggleAnswerKey = (optionIndex: number) => {
		const currentOptions = question?.options ?? [];
		if (question?.questionType === "multiple_choice") {
			const alreadySelected = Boolean(currentOptions[optionIndex]?.isCorrect);
			currentOptions.forEach((_, idx) => {
				setValue(
					`questions.${index}.options.${idx}.isCorrect`,
					alreadySelected ? false : idx === optionIndex,
					{ shouldDirty: true, shouldValidate: true },
				);
			});
			return;
		}
		const current = Boolean(currentOptions[optionIndex]?.isCorrect);
		setValue(`questions.${index}.options.${optionIndex}.isCorrect`, !current, {
			shouldDirty: true,
			shouldValidate: true,
		});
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
						Susun pertanyaan, bobot poin, opsi, dan kunci jawabannya.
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
						<ArrowUp className="size-3.5" />
					</Button>
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => onMove("down")}
						disabled={isLast}
						aria-label={`Pindahkan pertanyaan ${index + 1} ke bawah`}
					>
						<ArrowDown className="size-3.5" />
					</Button>
					<Button type="button" size="sm" variant="outline" onClick={onDuplicate}>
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

			<div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,220px)_140px_1fr] sm:items-end">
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

				<label className="text-xs font-medium">
					Poin soal
					<Input
						type="number"
						min={0}
						max={1000}
						step="0.5"
						aria-label={`Poin pertanyaan ${index + 1}`}
						{...register(`questions.${index}.points`, {
							setValueAs: (value: string) => (value === "" ? 0 : Number(value)),
						})}
						className="mt-1 h-10 rounded-xl border-slate-200 bg-slate-50 text-sm dark:border-slate-700 dark:bg-[#0c1322]"
					/>
					{questionErrors?.points && (
						<span role="alert" className="mt-1 block text-xs text-rose-600">
							{questionErrors.points.message}
						</span>
					)}
				</label>

				<label className="flex h-10 items-center gap-2 text-xs font-medium">
					<Switch
						aria-label={`Wajib dijawab pertanyaan ${index + 1}`}
						checked={question?.isRequired ?? false}
						onCheckedChange={(checked) =>
							setValue(`questions.${index}.isRequired`, checked, {
								shouldDirty: true,
							})
						}
					/>
					Wajib dijawab
				</label>
			</div>

			{isChoice ? (
				<div className="mt-4 space-y-2">
					<div className="flex items-center justify-between gap-2">
						<p className="text-xs font-semibold">Pilihan jawaban &amp; kunci jawaban</p>
						<p className="text-[11px] text-slate-500">
							{question?.questionType === "multiple_choice"
								? "Pilih 1 kunci jawaban benar"
								: "Pilih satu atau lebih kunci jawaban benar"}
						</p>
					</div>
					{optionFields.map((field, optionIndex) => {
						const isCorrect = Boolean(question?.options?.[optionIndex]?.isCorrect);
						return (
							<div
								key={field.id}
								className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 transition-colors ${
									isCorrect
										? "border-emerald-300 bg-emerald-50/70 dark:border-emerald-700/70 dark:bg-emerald-950/30"
										: "border-transparent"
								}`}
							>
								<input
									type={question?.questionType === "checkbox" ? "checkbox" : "radio"}
									name={
										question?.questionType === "checkbox"
											? undefined
											: `answer-key-${index}`
									}
									aria-label={`Kunci jawaban pilihan ${optionIndex + 1} pertanyaan ${index + 1}`}
									title="Tandai sebagai kunci jawaban"
									checked={isCorrect}
									onChange={() => toggleAnswerKey(optionIndex)}
									className="size-4 shrink-0 cursor-pointer accent-emerald-600"
								/>
								<Input
									aria-label={`Pilihan ${optionIndex + 1} pertanyaan ${index + 1}`}
									{...register(`questions.${index}.options.${optionIndex}.label`)}
									className="h-9 rounded-lg"
								/>
								{isCorrect && (
									<span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
										Kunci
									</span>
								)}
								<Button
									type="button"
									variant="ghost"
									size="sm"
									aria-label={`Hapus pilihan ${optionIndex + 1}`}
									onClick={() => remove(optionIndex)}
									disabled={optionFields.length <= 1}
								>
									<X className="size-3.5" />
								</Button>
							</div>
						);
					})}
					{questionErrors?.options && (
						<p role="alert" className="text-xs text-rose-600">
							{typeof questionErrors.options.message === "string"
								? questionErrors.options.message
								: "Periksa pilihan jawaban."}
						</p>
					)}
					<div className="flex flex-wrap items-center justify-between gap-2 pt-1">
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() =>
								append({
									label: `Opsi ${optionFields.length + 1}`,
									isCorrect: false,
								})
							}
							disabled={optionFields.length >= 20}
						>
							Tambah opsi
						</Button>
						<label className="flex items-center gap-2 text-xs">
							<Switch
								aria-label={`Izinkan Lainnya pertanyaan ${index + 1}`}
								checked={question?.allowOther ?? false}
								onCheckedChange={(checked) =>
									setValue(`questions.${index}.allowOther`, checked, {
										shouldDirty: true,
										shouldValidate: true,
									})
								}
							/>
							Izinkan “Lainnya”
						</label>
					</div>
				</div>
			) : (
				<div className="mt-4 rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-500 dark:border-slate-700">
					Siswa akan mengisi jawaban berbasis teks (dinilai manual oleh pengajar).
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
	attachedFile = null,
	isUploadingFile = false,
	onFileChange,
	onRemoveFile,
	onOpenFile,
}: QuestionBuilderProps) {
	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const { fields, append, remove, move, insert } = useFieldArray({
		control,
		name: "questions",
	});
	const questions = useWatch({ control, name: "questions" });
	const totalPoints = calculateTotalQuestionPoints(questions);
	const insertQuestion = insert as unknown as (index: number, value: never) => void;
	const appendQuestion = append as unknown as (value: never) => void;

	const removeQuestion = (index: number) => {
		const question = questions?.[index];
		const hasContent = Boolean(
			question?.prompt?.trim() ||
				question?.options?.some((option) => option.label.trim()),
		);
		if (
			hasContent &&
			typeof window !== "undefined" &&
			!window.confirm("Hapus pertanyaan ini?")
		) {
			return;
		}
		remove(index);
	};
	return <div className="space-y-4" aria-label="Pembuat soal">
		<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200/80 bg-slate-50/95 p-3 shadow-md dark:border-blue-900/70 dark:bg-[#0e1728]/95"><div><h2 className="text-sm font-bold">Soal</h2><p className="mt-1 text-xs text-slate-500">Tambahkan sampai 100 soal. Urutan dapat diubah dengan tombol panah.</p></div><Button type="button" onClick={() => appendQuestion(defaultQuestion() as never)} className="shadow-sm">Tambah soal</Button></div>
		<div className="max-h-[calc(100dvh-18rem)] space-y-4 overflow-y-auto overscroll-contain pr-1 pb-2" aria-label="Daftar soal">
		{fields.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-[#111927]">Belum ada soal. Tambahkan soal pertama untuk memulai.</div> : fields.map((field, index) => <QuestionCard key={field.id} index={index} control={control} register={register} setValue={setValue} errors={errors} isFirst={index === 0} isLast={index === fields.length - 1} onMove={(direction) => move(index, direction === "up" ? index - 1 : index + 1)} onDuplicate={() => insertQuestion(index + 1, (questions?.[index] ?? defaultQuestion()) as never)} onDelete={() => removeQuestion(index)} />)}
		</div>
		{fields.length > 0 ? <p className="sr-only" aria-live="polite">{fields.length} soal tersimpan</p> : null}
	</div>;

	return (
		<div className="space-y-4" aria-label="Pembuat soal">
			<div className="sticky top-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200/80 bg-slate-50/95 p-3 shadow-md backdrop-blur dark:border-blue-900/70 dark:bg-[#0e1728]/95">
				<div>
					<div className="flex flex-wrap items-center gap-2">
						<h2 className="text-sm font-bold">Soal</h2>
						<span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
							Total Poin: {totalPoints}
						</span>
					</div>
					<p className="mt-1 text-xs text-slate-500">
						Tambahkan sampai 100 soal atau unggah file soal. Urutan dapat diubah dengan tombol panah.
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

			{onFileChange && (
				<section
					aria-label="Unggah file soal"
					className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]"
				>
					<div className="flex items-center justify-between gap-3">
						<div>
							<h3 className="text-sm font-bold text-slate-900 dark:text-white">
								Unggah File Soal
							</h3>
							<p className="mt-1 text-xs text-slate-500">
								PDF, DOC/DOCX, XLS/XLSX, ZIP, PNG/JPG — maksimal 10 MB.
							</p>
						</div>
						<Upload className="size-5 text-blue-600" />
					</div>
					<input
						ref={fileInputRef}
						id="task_form_file"
						type="file"
						accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,.png,.jpg,.jpeg"
						onChange={onFileChange}
						className="hidden"
					/>
					{attachedFile ? (
						<div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-[#0c1322]">
							<button
								type="button"
								className="flex min-w-0 items-center gap-2 text-left"
								onClick={() => onOpenFile?.(attachedFile)}
							>
								<Paperclip className="size-4 shrink-0 text-blue-600" />
								<span className="truncate text-sm">
									{attachedFile.originalName}{" "}
									<small className="text-slate-500">
										({formatBytes(attachedFile.fileSize)})
									</small>
								</span>
							</button>
							<span className="flex shrink-0 gap-2">
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={isUploadingFile}
									onClick={() => fileInputRef.current?.click()}
								>
									Ganti
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									aria-label="Hapus lampiran"
									onClick={() => onRemoveFile?.()}
								>
									<Trash2 className="size-4 text-rose-600" />
								</Button>
							</span>
						</div>
					) : (
						<Button
							type="button"
							variant="outline"
							disabled={isUploadingFile}
							onClick={() => fileInputRef.current?.click()}
							className="mt-4 w-full border-dashed"
						>
							{isUploadingFile ? "Mengunggah berkas..." : "Pilih Berkas Soal"}
						</Button>
					)}
				</section>
			)}

			{fields.length === 0 ? (
				<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-[#111927]">
					Belum ada soal. Tambahkan soal pertama atau unggah file soal untuk memulai.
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
		</div>
	);
}
