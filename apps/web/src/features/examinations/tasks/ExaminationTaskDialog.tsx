import { zodResolver } from "@hookform/resolvers/zod";
import { FileText, Paperclip, Trash2, Upload } from "lucide-react";
import type { ChangeEvent, MouseEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ApiError } from "@/lib/api";
import {
	combineExaminationDateTime,
	splitExaminationDateTime,
} from "../utils/examination-date-time";
import { openExaminationTaskFileApi } from "./api";
import { useUploadExaminationTaskFile } from "./hooks";
import type {
	ExaminationTask,
	ExaminationTaskFile,
	ExaminationTaskInput,
} from "./types";

const examinationTaskFormSchema = z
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

type ExaminationTaskFormValues = z.infer<typeof examinationTaskFormSchema>;

interface ExaminationTaskDialogProps {
	open: boolean;
	item?: ExaminationTask | null;
	assignmentTypes?: { id: string; name: string }[];
	assignmentTypesLoading?: boolean;
	assignmentTypesError?: string | null;
	assignmentTypesEmpty?: boolean;
	assignmentTypesRetry?: () => void;
	isSaving: boolean;
	onClose: () => void;
	onSave: (input: ExaminationTaskInput) => Promise<void>;
}

const controlInputClass =
	"h-10 rounded-xl border-slate-200 bg-slate-50 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus-visible:ring-0 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200 dark:placeholder:text-slate-500";
const controlSelectClass =
	"h-10 rounded-xl border-slate-200 bg-slate-50 text-sm text-slate-800 focus:border-blue-500 focus-visible:ring-0 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200";

const ALLOWED_FILE_EXTENSIONS = new Set([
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
const MAX_TASK_FILE_BYTES = 10 * 1024 * 1024;

function formatBytes(size: number | null | undefined): string {
	if (!size || size <= 0) return "";
	if (size < 1024) return `${size} B`;
	if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
	return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function openNativePicker(event: MouseEvent<HTMLInputElement>) {
	try {
		event.currentTarget.showPicker?.();
	} catch {
		/* Browser may reject programmatic picker calls. */
	}
}

export function ExaminationTaskDialog({
	open,
	item,
	assignmentTypes = [],
	assignmentTypesLoading = false,
	assignmentTypesError = null,
	assignmentTypesEmpty = false,
	assignmentTypesRetry,
	isSaving,
	onClose,
	onSave,
}: ExaminationTaskDialogProps) {
	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const [attachedFile, setAttachedFile] = useState<ExaminationTaskFile | null>(
		null,
	);
	const uploadMutation = useUploadExaminationTaskFile();

	const {
		register,
		handleSubmit,
		reset,
		setValue,
		watch,
		formState: { errors },
	} = useForm<ExaminationTaskFormValues>({
		resolver: zodResolver(examinationTaskFormSchema),
		defaultValues: {
			title: "",
			assignmentTypeId: "",
			instructions: "",
			scheduledDate: "",
			scheduledTime: "",
			durationMinutes: undefined,
			maximumScore: undefined,
			isPublished: false,
		},
	});

	// eslint-disable-next-line react-hooks/incompatible-library
	const isPublished = watch("isPublished");

	useEffect(() => {
		if (!open) return;
		const dt = splitExaminationDateTime(item?.scheduledAt ?? item?.dueDate);
		setAttachedFile(item?.file ?? null);
		reset({
			title: item?.title ?? "",
			assignmentTypeId: item?.assignmentTypeId ?? "",
			instructions: item?.instructions ?? "",
			scheduledDate: dt.date,
			scheduledTime: dt.time,
			durationMinutes: item?.durationMinutes ?? undefined,
			maximumScore: item?.maximumScore ?? undefined,
			isPublished: item?.isPublished ?? false,
		});
	}, [open, item, reset]);

	const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
		const selectedFile = event.target.files?.[0];
		if (!selectedFile) return;

		const dotIndex = selectedFile.name.lastIndexOf(".");
		const ext =
			dotIndex >= 0 ? selectedFile.name.slice(dotIndex).toLowerCase() : "";
		if (!ALLOWED_FILE_EXTENSIONS.has(ext)) {
			toast.error(
				"Format berkas tidak didukung. Gunakan PDF, DOC/DOCX, XLS/XLSX, ZIP, PNG, atau JPG.",
			);
			event.target.value = "";
			return;
		}
		if (selectedFile.size > MAX_TASK_FILE_BYTES) {
			toast.error("Ukuran berkas melebihi batas maksimal 10 MB.");
			event.target.value = "";
			return;
		}

		try {
			const uploaded = await uploadMutation.mutateAsync(selectedFile);
			setAttachedFile(uploaded);
			toast.success("Berkas soal berhasil diunggah.");
		} catch (error) {
			const detail =
				error instanceof ApiError
					? error.fieldErrors[0]?.message || error.message
					: error instanceof Error
						? error.message
						: "Gagal mengunggah berkas soal.";
			toast.error(detail);
		} finally {
			event.target.value = "";
		}
	};

	const submitForm = async (values: ExaminationTaskFormValues) => {
		const combinedScheduledAt =
			values.scheduledDate && values.scheduledTime
				? combineExaminationDateTime(values.scheduledDate, values.scheduledTime)
				: null;
		await onSave({
			title: values.title.trim(),
			assignmentTypeId: values.assignmentTypeId || null,
			instructions: values.instructions?.trim() || null,
			fileId: attachedFile?.id ?? null,
			scheduledAt: combinedScheduledAt ?? null,
			durationMinutes:
				values.durationMinutes !== undefined ? values.durationMinutes : null,
			maximumScore:
				values.maximumScore !== undefined ? values.maximumScore : null,
			isPublished: values.isPublished,
		});
	};

	return (
		<Dialog open={open} onOpenChange={(value) => !value && onClose()}>
			<DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden border-slate-200 bg-white p-0 text-slate-900 dark:border-slate-800/80 dark:bg-[#111927] dark:text-slate-100 sm:max-w-xl">
				<DialogHeader className="shrink-0 border-b border-slate-200 px-6 py-4 dark:border-slate-800/80">
					<DialogTitle className="text-slate-900 dark:text-white">
						{item ? "Ubah Tugas Ujian" : "Tambah Tugas Ujian"}
					</DialogTitle>
					<DialogDescription className="text-slate-500 dark:text-slate-400">
						Kelola detail pelaksanaan, berkas soal, jadwal, dan status publikasi
						tugas ujian.
					</DialogDescription>
				</DialogHeader>

				<form
					className="flex min-h-0 flex-1 flex-col"
					onSubmit={handleSubmit(submitForm)}
				>
					<div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
						{/* Baris 1: Judul Tugas Ujian * | Jenis Tugas */}
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
								<label htmlFor="task_title" className="block font-medium">
									Judul Tugas Ujian <span className="text-rose-500">*</span>
								</label>
								<Input
									id="task_title"
									placeholder="Contoh: Soal Praktik Web API"
									className={controlInputClass}
									{...register("title")}
								/>
								{errors.title && (
									<span className="text-xs text-rose-500">
										{errors.title.message}
									</span>
								)}
							</div>

							<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
								<label
									htmlFor="task_assignment_type"
									className="block font-medium"
								>
									Jenis Tugas
								</label>
								<Select
									id="task_assignment_type"
									className={controlSelectClass}
									{...register("assignmentTypeId")}
								>
									<option value="">Tanpa jenis tugas</option>
						{assignmentTypesLoading && (
							<option value="" disabled>
								Memuat jenis tugas...
							</option>
						)}
									{assignmentTypes.map((typeOption) => (
										<option key={typeOption.id} value={typeOption.id}>
											{typeOption.name}
										</option>
									))}
								</Select>
					{assignmentTypesError && (
						<div className="flex items-center gap-2 text-xs text-rose-500">
							<span>{assignmentTypesError}</span>
							<button
								type="button"
								className="underline"
								onClick={assignmentTypesRetry}
							>
								Coba lagi
							</button>
						</div>
					)}
					{assignmentTypesEmpty && !assignmentTypesError && (
						<p className="text-xs text-slate-500">
							Belum ada jenis tugas. Tambahkan dulu di halaman{" "}
							<a className="text-blue-600 underline" href="/assignment-types">
								Jenis Tugas
							</a>.
						</p>
					)}
								{errors.assignmentTypeId && (
									<span className="text-xs text-rose-500">
										{errors.assignmentTypeId.message}
									</span>
								)}
							</div>
						</div>

						<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
							<label htmlFor="task_instructions" className="block font-medium">
								Instruksi / Deskripsi Soal
							</label>
							<textarea
								id="task_instructions"
								placeholder="Tuliskan petunjuk pengerjaan atau deskripsi soal..."
								{...register("instructions")}
								className="min-h-24 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200 dark:placeholder:text-slate-500"
							/>
						</div>

						<div className="space-y-2 text-sm text-slate-800 dark:text-slate-200">
							<label htmlFor="task_file_input" className="block font-medium">
								Berkas Soal (Opsional)
							</label>
							<input
								id="task_file_input"
								ref={fileInputRef}
								type="file"
								accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,.png,.jpg,.jpeg"
								onChange={handleFileChange}
								className="hidden"
							/>

							{attachedFile ? (
								<div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700/60 dark:bg-[#0c1322]">
									<div className="flex min-w-0 items-center gap-2">
										<Paperclip className="size-4 shrink-0 text-blue-600 dark:text-blue-400" />
										<button
											type="button"
											onClick={() =>
												void openExaminationTaskFileApi(attachedFile).catch(
													(err) =>
														toast.error(
															err instanceof Error
																? err.message
																: "Gagal membuka berkas.",
														),
												)
											}
											className="min-w-0 text-left hover:underline"
										>
											<p className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
												{attachedFile.originalName}
											</p>
											{attachedFile.fileSize ? (
												<p className="text-[11px] text-slate-500 dark:text-slate-400">
													{formatBytes(attachedFile.fileSize)}
												</p>
											) : null}
										</button>
									</div>
									<div className="flex shrink-0 items-center gap-1.5">
										<Button
											type="button"
											variant="outline"
											size="sm"
											disabled={uploadMutation.isPending}
											onClick={() => fileInputRef.current?.click()}
											className="h-7 rounded-lg px-2 text-xs"
										>
											Ganti
										</Button>
										<Button
											type="button"
											variant="outline"
											size="sm"
											aria-label="Hapus lampiran"
											onClick={() => setAttachedFile(null)}
											className="h-7 rounded-lg px-2 text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
										>
											<Trash2 className="size-3.5" />
										</Button>
									</div>
								</div>
							) : (
								<button
									type="button"
									disabled={uploadMutation.isPending}
									onClick={() => fileInputRef.current?.click()}
									className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-xs font-medium text-slate-600 transition-colors hover:border-blue-500 hover:text-blue-600 disabled:opacity-50 dark:border-slate-700 dark:bg-[#0c1322] dark:text-slate-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
								>
									{uploadMutation.isPending ? (
										<span>Mengunggah berkas...</span>
									) : (
										<>
											<Upload className="size-4" />
											<span>
												Pilih Berkas Soal (PDF, DOCX, XLSX, ZIP, PNG/JPG)
											</span>
										</>
									)}
								</button>
							)}
						</div>

						{/* Baris 4: Tanggal Pelaksanaan | Jam Pelaksanaan */}
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
								<label
									htmlFor="task_scheduled_date"
									className="block font-medium"
								>
									Tanggal Pelaksanaan
								</label>
								<Input
									id="task_scheduled_date"
									type="date"
									onClick={openNativePicker}
									className={`${controlInputClass} [color-scheme:light] dark:[color-scheme:dark]`}
									{...register("scheduledDate")}
								/>
								{errors.scheduledDate && (
									<span className="text-xs text-rose-500">
										{errors.scheduledDate.message}
									</span>
								)}
							</div>

							<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
								<label
									htmlFor="task_scheduled_time"
									className="block font-medium"
								>
									Jam Pelaksanaan
								</label>
								<Input
									id="task_scheduled_time"
									type="time"
									onClick={openNativePicker}
									className={`${controlInputClass} [color-scheme:light] dark:[color-scheme:dark]`}
									{...register("scheduledTime")}
								/>
								{errors.scheduledTime && (
									<span className="text-xs text-rose-500">
										{errors.scheduledTime.message}
									</span>
								)}
							</div>
						</div>

						{/* Baris 5: Durasi (menit) | Nilai Maksimum */}
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
								<label
									htmlFor="task_duration_minutes"
									className="block font-medium"
								>
									Durasi (menit)
								</label>
								<Input
									id="task_duration_minutes"
									type="number"
									min="1"
									placeholder="90"
									className={controlInputClass}
									{...register("durationMinutes", {
										setValueAs: (value: string) =>
											value === "" ? undefined : Number(value),
									})}
								/>
								{errors.durationMinutes && (
									<span className="text-xs text-rose-500">
										{errors.durationMinutes.message}
									</span>
								)}
							</div>

							<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
								<label htmlFor="task_max_score" className="block font-medium">
									Nilai Maksimum
								</label>
								<Input
									id="task_max_score"
									type="number"
									min="0"
									max="1000"
									step="0.01"
									placeholder="100"
									className={controlInputClass}
									{...register("maximumScore", {
										setValueAs: (value: string) =>
											value === "" ? undefined : Number(value),
									})}
								/>
								{errors.maximumScore && (
									<span className="text-xs text-rose-500">
										{errors.maximumScore.message}
									</span>
								)}
							</div>
						</div>

						<div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#0b1120]/60">
							<div className="space-y-0.5">
								<label
									htmlFor="task_is_published"
									className="flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-white"
								>
									<FileText className="size-4 text-blue-600 dark:text-blue-400" />
									<span>Publikasikan Tugas Ujian</span>
								</label>
								<p className="text-xs text-slate-500 dark:text-slate-400">
									Jika nonaktif (Draft), berkas dan instruksi belum ditampilkan
									ke siswa.
								</p>
							</div>
							<Switch
								id="task_is_published"
								aria-label="Publikasikan Tugas Ujian"
								checked={isPublished}
								onCheckedChange={(checked) =>
									setValue("isPublished", checked, { shouldDirty: true })
								}
							/>
						</div>
					</div>

					<DialogFooter className="shrink-0 border-t border-slate-200 bg-white px-6 py-4 dark:border-slate-800/80 dark:bg-[#111927]">
						<Button
							type="button"
							variant="outline"
							onClick={onClose}
							disabled={isSaving || uploadMutation.isPending}
							className="rounded-xl border-slate-200 dark:border-slate-700/70 dark:bg-slate-800/60 dark:text-slate-200"
						>
							Batal
						</Button>
						<Button
							type="submit"
							disabled={isSaving || uploadMutation.isPending}
							className="rounded-xl bg-blue-600 text-white hover:bg-blue-500"
						>
							{isSaving ? "Menyimpan..." : "Simpan Tugas Ujian"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
