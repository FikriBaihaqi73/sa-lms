import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	Check,
	FileText,
	Paperclip,
	Save,
	Trash2,
	Upload,
} from "lucide-react";
import type { ChangeEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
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
import { ExaminationTypeSelect } from "@/features/examination-types/components/ExaminationTypeSelect";
import { useExaminationTypeOptions } from "@/features/examination-types/hooks/useExaminationTypes";
import { ApiError } from "@/lib/api";
import { openExaminationTaskFileApi } from "./api";
import {
	buildExaminationTaskPayload,
	type ExaminationTaskFormValues,
	examinationTaskDefaultValues,
	examinationTaskFormSchema,
	formatBytes,
	splitExaminationDateTime,
	validateTaskFile,
} from "./form-utils";
import {
	useCreateExaminationTask,
	useExaminationTask,
	useUpdateExaminationTask,
	useUploadExaminationTaskFile,
} from "./hooks";
import { QuestionBuilder } from "./QuestionBuilder";
import type { ExaminationTaskFile } from "./types";

interface ExaminationTaskFormPageProps {
	examinationId: string;
	taskId?: string;
}

const cardClass =
	"rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]";
const inputClass =
	"h-10 rounded-xl border-slate-200 bg-slate-50 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus-visible:ring-0 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200 dark:placeholder:text-slate-500";

function errorMessage(error: unknown): string {
	return error instanceof Error
		? error.message
		: "Terjadi kesalahan. Silakan coba lagi.";
}

function formatPreviewDate(value: string | null | undefined): string {
	if (!value) return "Belum dijadwalkan";
	return new Intl.DateTimeFormat("id-ID", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));
}

function FormCard({
	children,
	className = "",
}: {
	children: ReactNode;
	className?: string;
}) {
	return <section className={`${cardClass} ${className}`}>{children}</section>;
}

function LoadingState() {
	return (
		<main className="min-h-full bg-[#f5f5f4] p-4 dark:bg-[#0e141f] sm:p-6">
			<div className="mx-auto max-w-5xl space-y-4">
				<div className="h-10 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
				<div className="h-56 animate-pulse rounded-2xl bg-white dark:bg-[#111927]" />
				<div className="h-40 animate-pulse rounded-2xl bg-white dark:bg-[#111927]" />
			</div>
		</main>
	);
}

export function ExaminationTaskFormPage({
	examinationId,
	taskId,
}: ExaminationTaskFormPageProps) {
	const navigate = useNavigate();
	const isEdit = Boolean(taskId);
	const taskQuery = useExaminationTask(examinationId, taskId ?? "");
	const typesQuery = useExaminationTypeOptions();
	const createMutation = useCreateExaminationTask(examinationId);
	const updateMutation = useUpdateExaminationTask(examinationId);
	const uploadMutation = useUploadExaminationTaskFile();
	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const [attachedFile, setAttachedFile] = useState<ExaminationTaskFile | null>(
		null,
	);
	const [publishConfirmationOpen, setPublishConfirmationOpen] = useState(false);
	const [discardConfirmationOpen, setDiscardConfirmationOpen] = useState(false);
	const [activeTab, setActiveTab] = useState<"questions" | "settings">(
		"questions",
	);

	const {
		register,
		handleSubmit,
		reset,
		setError,
		setValue,
		control,
		watch,
		formState: { errors, isDirty },
	} = useForm<ExaminationTaskFormValues>({
		resolver: zodResolver(examinationTaskFormSchema) as never,
		defaultValues: examinationTaskDefaultValues,
	});

	// eslint-disable-next-line react-hooks/incompatible-library
	const values = watch();
	const isSaving = createMutation.isPending || updateMutation.isPending;
	const examinationTypes = typesQuery.data ?? [];
	const previewScheduledAt = useMemo(
		() =>
			values.scheduledDate && values.scheduledTime
				? `${values.scheduledDate}T${values.scheduledTime}`
				: null,
		[values.scheduledDate, values.scheduledTime],
	);

	useEffect(() => {
		if (!taskQuery.data) return;
		const task = taskQuery.data;
		const dateTime = splitExaminationDateTime(task.scheduledAt ?? task.dueDate);
		setAttachedFile(task.file);
		reset({
			title: task.title,
			examinationTypeId: task.examinationTypeId ?? "",
			instructions: task.instructions ?? "",
			scheduledDate: dateTime.date,
			scheduledTime: dateTime.time,
			durationMinutes: task.durationMinutes ?? undefined,
			maximumScore: task.maximumScore ?? undefined,
			isPublished: task.isPublished,
			questions: task.questions.map((question) => ({
				questionType: question.questionType,
				prompt: question.prompt,
				description: question.description ?? "",
				isRequired: question.isRequired,
				allowOther: question.allowOther,
				options: question.options.map((option) => ({ label: option.label })),
			})) as ExaminationTaskFormValues["questions"],
		});
	}, [reset, taskQuery.data]);

	const goBack = () => {
		void navigate({
			to: "/examinations/$examinationId/tasks",
			params: { examinationId },
		});
	};

	const cancel = () => {
		if (isDirty) {
			setDiscardConfirmationOpen(true);
			return;
		}
		goBack();
	};

	const handleApiError = (error: unknown) => {
		if (error instanceof ApiError && error.status === 400) {
			let mapped = false;
			for (const fieldError of error.fieldErrors) {
				if (
					fieldError.field === "title" ||
					fieldError.field === "examinationTypeId" ||
					fieldError.field === "instructions" ||
					fieldError.field === "scheduledDate" ||
					fieldError.field === "scheduledTime" ||
					fieldError.field === "durationMinutes" ||
					fieldError.field === "maximumScore" ||
					fieldError.field === "isPublished"
				) {
					setError(fieldError.field as never, { message: fieldError.message });
					mapped = true;
				}
			}
			if (mapped) return;
		}
		toast.error(errorMessage(error));
	};

	const save = async (formValues: ExaminationTaskFormValues) => {
		try {
			const payload = buildExaminationTaskPayload(
				formValues,
				attachedFile,
				Boolean(taskId) || formValues.questions.length > 0,
			);
			if (taskId) {
				await updateMutation.mutateAsync({ taskId, input: payload });
				toast.success("Tugas ujian berhasil diperbarui.");
			} else {
				await createMutation.mutateAsync(payload);
				toast.success("Tugas ujian berhasil ditambahkan.");
			}
			goBack();
		} catch (error) {
			handleApiError(error);
		}
	};

	const saveDraft = () => {
		void handleSubmit((formValues) =>
			save({ ...formValues, isPublished: false }),
		)();
	};

	const requestPublish = () => setPublishConfirmationOpen(true);
	const confirmPublish = () => {
		setPublishConfirmationOpen(false);
		void handleSubmit((formValues) =>
			save({ ...formValues, isPublished: true }),
		)();
	};

	const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
		const selectedFile = event.target.files?.[0];
		if (!selectedFile) return;
		const validationError = validateTaskFile(selectedFile);
		if (validationError) {
			toast.error(validationError);
			event.target.value = "";
			return;
		}
		try {
			const uploaded = await uploadMutation.mutateAsync(selectedFile);
			setAttachedFile(uploaded);
			toast.success("Berkas soal berhasil diunggah.");
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			event.target.value = "";
		}
	};

	if (isEdit && taskQuery.isPending) return <LoadingState />;
	if (isEdit && taskQuery.isError) {
		return (
			<main className="min-h-full bg-[#f5f5f4] p-4 dark:bg-[#0e141f] sm:p-6">
				<div className="mx-auto max-w-3xl rounded-2xl border border-rose-200 bg-white p-8 text-center dark:border-rose-900/50 dark:bg-[#111927]">
					<p className="text-sm text-rose-600 dark:text-rose-400">
						{errorMessage(taskQuery.error)}
					</p>
					<div className="mt-4 flex justify-center gap-2">
						<Button
							type="button"
							variant="outline"
							onClick={() => void taskQuery.refetch()}
						>
							Coba lagi
						</Button>
						<Button type="button" onClick={goBack}>
							Kembali ke Daftar
						</Button>
					</div>
				</div>
			</main>
		);
	}

	return (
		<>
			<main className="min-h-full bg-[#f5f5f4] p-4 pb-[calc(11rem+env(safe-area-inset-bottom))] text-slate-800 dark:bg-[#0e141f] dark:text-slate-100 sm:p-6 md:pb-24">
				<div className="mx-auto max-w-6xl">
					<header className="mb-5 flex flex-wrap items-center justify-between gap-3">
						<div>
							<p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
								TUGAS UJIAN
							</p>
							<h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
								{isEdit ? "Ubah Tugas Ujian" : "Tambah Tugas Ujian"}
							</h1>
						</div>
						<Button
							type="button"
							variant="outline"
							onClick={cancel}
							className="rounded-xl"
						>
							<ArrowLeft className="size-4" /> Kembali ke Daftar
						</Button>
					</header>

					<div
						className="mb-5 flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111927]"
						role="tablist"
						aria-label="Bagian tugas ujian"
					>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "questions"}
							onClick={() => setActiveTab("questions")}
							className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === "questions" ? "bg-blue-600 text-white" : "text-slate-500"}`}
						>
							Soal ({values.questions.length})
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "settings"}
							onClick={() => setActiveTab("settings")}
							className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === "settings" ? "bg-blue-600 text-white" : "text-slate-500"}`}
						>
							Pengaturan
						</button>
					</div>
					<form
						onSubmit={handleSubmit(save)}
						noValidate
						className="grid gap-5 lg:grid-cols-[minmax(0,768px)_280px] lg:items-start lg:justify-center"
					>
						<div className="space-y-5">
							{activeTab === "questions" ? (
								<QuestionBuilder
									control={control}
									register={register}
									setValue={setValue}
									errors={errors}
								/>
							) : (
								<>
									<FormCard className="overflow-hidden border-t-4 border-t-blue-600">
										<input
											id="task_form_title"
											aria-label="Judul tugas ujian"
											placeholder="Judul tugas ujian"
											{...register("title")}
											className={`w-full border-0 border-b bg-transparent px-0 py-2 text-2xl font-semibold text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 dark:text-white ${errors.title ? "border-rose-400" : "border-slate-200 dark:border-slate-700"}`}
										/>
										{errors.title && (
											<p role="alert" className="mt-2 text-xs text-rose-600">
												{errors.title.message}
											</p>
										)}
										<textarea
											aria-label="Instruksi atau deskripsi tugas"
											placeholder="Instruksi atau deskripsi tugas"
											{...register("instructions")}
											className="mt-4 min-h-24 w-full resize-y border-0 bg-transparent px-0 text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-300"
										/>
									</FormCard>

									<FormCard>
										<label
											htmlFor="task-type"
											className="block text-sm font-bold text-slate-900 dark:text-white"
										>
											Jenis Ujian
										</label>
										<p className="mt-1 mb-3 text-xs text-slate-500 dark:text-slate-400">
											Opsional. Pilihan ini dapat berbeda dari ujian induknya.
										</p>
										<ExaminationTypeSelect
											id="task-type"
											className={inputClass}
											{...register("examinationTypeId")}
											value={values.examinationTypeId ?? ""}
										/>
										{errors.examinationTypeId && (
											<p role="alert" className="text-xs text-rose-600">
												{errors.examinationTypeId.message}
											</p>
										)}
									</FormCard>

									<FormCard>
										<h2 className="text-sm font-bold text-slate-900 dark:text-white">
											Jadwal Pelaksanaan
										</h2>
										<p className="mt-1 text-xs text-slate-500">
											Isi tanggal dan jam bersama-sama jika tugas memiliki
											jadwal.
										</p>
										<div className="mt-4 grid gap-4 sm:grid-cols-3">
											<label
												htmlFor="task-scheduledDate"
												className="text-xs font-medium"
											>
												Tanggal Pelaksanaan
												<Input
													id="task-scheduledDate"
													type="date"
													{...register("scheduledDate")}
													className={`mt-1 ${inputClass}`}
												/>
												{errors.scheduledDate && (
													<span
														role="alert"
														className="mt-1 block text-rose-600"
													>
														{errors.scheduledDate.message}
													</span>
												)}
											</label>
											<label
												htmlFor="task-scheduledTime"
												className="text-xs font-medium"
											>
												Jam Pelaksanaan
												<Input
													id="task-scheduledTime"
													type="time"
													{...register("scheduledTime")}
													className={`mt-1 ${inputClass}`}
												/>
												{errors.scheduledTime && (
													<span
														role="alert"
														className="mt-1 block text-rose-600"
													>
														{errors.scheduledTime.message}
													</span>
												)}
											</label>
											<label
												htmlFor="task-durationMinutes"
												className="text-xs font-medium"
											>
												Durasi (menit)
												<Input
													id="task-durationMinutes"
													type="number"
													min="1"
													{...register("durationMinutes", {
														setValueAs: (value: string) =>
															value === "" ? undefined : Number(value),
													})}
													className={`mt-1 ${inputClass}`}
												/>
												{errors.durationMinutes && (
													<span
														role="alert"
														className="mt-1 block text-rose-600"
													>
														{errors.durationMinutes.message}
													</span>
												)}
											</label>
										</div>
									</FormCard>

									<FormCard>
										<h2 className="text-sm font-bold text-slate-900 dark:text-white">
											Penilaian
										</h2>
										<p className="mt-1 text-xs text-slate-500">
											Nilai maksimum berada pada rentang 0 sampai 1000.
										</p>
										<label
											htmlFor="task-score"
											className="mt-4 block max-w-xs text-xs font-medium"
										>
											Nilai Maksimum
											<Input
												id="task-score"
												type="number"
												min="0"
												max="1000"
												step="0.01"
												{...register("maximumScore", {
													setValueAs: (value: string) =>
														value === "" ? undefined : Number(value),
												})}
												className={`mt-1 ${inputClass}`}
											/>
											{errors.maximumScore && (
												<span role="alert" className="mt-1 block text-rose-600">
													{errors.maximumScore.message}
												</span>
											)}
										</label>
									</FormCard>

									<FormCard>
										<div className="flex items-center justify-between gap-3">
											<div>
												<h2 className="text-sm font-bold text-slate-900 dark:text-white">
													Lampiran Soal
												</h2>
												<p className="mt-1 text-xs text-slate-500">
													PDF, DOC/DOCX, XLS/XLSX, ZIP, PNG/JPG — maksimal 10
													MB.
												</p>
											</div>
											<Upload className="size-5 text-blue-600" />
										</div>
										<input
											ref={fileInputRef}
											id="task_form_file"
											type="file"
											accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,.png,.jpg,.jpeg"
											onChange={handleFileChange}
											className="hidden"
										/>
										{attachedFile ? (
											<div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-[#0c1322]">
												<button
													type="button"
													className="flex min-w-0 items-center gap-2 text-left"
													onClick={() =>
														void openExaminationTaskFileApi(attachedFile).catch(
															(error) => toast.error(errorMessage(error)),
														)
													}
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
														disabled={uploadMutation.isPending}
														onClick={() => fileInputRef.current?.click()}
													>
														Ganti
													</Button>
													<Button
														type="button"
														variant="outline"
														size="sm"
														aria-label="Hapus lampiran"
														onClick={() => setAttachedFile(null)}
													>
														<Trash2 className="size-4 text-rose-600" />
													</Button>
												</span>
											</div>
										) : (
											<Button
												type="button"
												variant="outline"
												disabled={uploadMutation.isPending}
												onClick={() => fileInputRef.current?.click()}
												className="mt-4 w-full border-dashed"
											>
												{uploadMutation.isPending
													? "Mengunggah berkas..."
													: "Pilih Berkas Soal"}
											</Button>
										)}
									</FormCard>

									<FormCard>
										<div className="flex items-center justify-between gap-4">
											<div>
												<h2 className="text-sm font-bold text-slate-900 dark:text-white">
													Status Publikasi
												</h2>
												<p className="mt-1 text-xs text-slate-500">
													{values.isPublished
														? "Terbit: tugas ditandai Terbit."
														: "Draf: tugas belum ditandai Terbit."}
												</p>
											</div>
											<Switch
												aria-label="Status publikasi"
												checked={values.isPublished}
												onCheckedChange={(checked) =>
													setValue("isPublished", checked, {
														shouldDirty: true,
													})
												}
											/>
										</div>
									</FormCard>
								</>
							)}
						</div>

						<aside className="hidden lg:block lg:sticky lg:top-6 lg:self-start">
							<FormCard>
								<h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
									<FileText className="size-4 text-blue-600" /> Pratinjau
								</h2>
								<div className="mt-4 space-y-3">
									<h3 className="text-lg font-semibold wrap-break-word">
										{values.title || "Judul tugas ujian"}
									</h3>
									<p className="whitespace-pre-wrap text-xs text-slate-500">
										{values.instructions ||
											"Instruksi atau deskripsi tugas belum diisi."}
									</p>
									<div className="flex flex-wrap gap-2 text-xs">
										<span className="rounded-full bg-blue-50 px-2 py-1 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
											{examinationTypes.find(
												(type) => type.id === values.examinationTypeId,
											)?.name ?? "Tanpa jenis ujian"}
										</span>
										<span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">
											{formatPreviewDate(previewScheduledAt)}
										</span>
									</div>
									<p className="text-xs text-slate-500">
										Durasi: {values.durationMinutes ?? "-"} menit
									</p>
									<p className="text-xs text-slate-500">
										Nilai maksimum: {values.maximumScore ?? "-"}
									</p>
									<p className="flex items-center gap-1 text-xs text-slate-500">
										<Paperclip className="size-3" />{" "}
										{attachedFile?.originalName ?? "Tanpa lampiran"}
									</p>
									<p
										className={`text-xs font-semibold ${values.isPublished ? "text-emerald-600" : "text-amber-600"}`}
									>
										{values.isPublished ? "Terbit" : "Draf"}
									</p>
								</div>
							</FormCard>
						</aside>
					</form>
				</div>
			</main>

			<div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lg backdrop-blur dark:border-slate-800 dark:bg-[#111927]/95">
				<div className="mx-auto grid max-w-6xl grid-cols-1 gap-2 md:flex md:flex-wrap md:justify-end">
					<Button
						type="button"
						variant="outline"
						onClick={cancel}
						disabled={isSaving || uploadMutation.isPending}
					>
						Batal
					</Button>
					<Button
						type="button"
						variant="outline"
						onClick={saveDraft}
						disabled={isSaving || uploadMutation.isPending}
					>
						<Save className="size-4" />
						{isSaving ? "Menyimpan..." : "Simpan sebagai Draf"}
					</Button>
					<Button
						type="button"
						onClick={requestPublish}
						disabled={isSaving || uploadMutation.isPending}
					>
						<Check className="size-4" /> Simpan & Terbitkan
					</Button>
				</div>
			</div>

			<AlertDialog
				open={publishConfirmationOpen}
				onOpenChange={setPublishConfirmationOpen}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Terbitkan tugas ujian?</AlertDialogTitle>
						<AlertDialogDescription>
							Setelah diterbitkan, tugas ditandai Terbit.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Batal</AlertDialogCancel>
						<AlertDialogAction onClick={confirmPublish}>
							Terbitkan
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
			<AlertDialog
				open={discardConfirmationOpen}
				onOpenChange={setDiscardConfirmationOpen}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Buang perubahan?</AlertDialogTitle>
						<AlertDialogDescription>
							Perubahan yang belum disimpan akan hilang.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Tetap di halaman</AlertDialogCancel>
						<AlertDialogAction onClick={goBack}>
							Buang perubahan
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
