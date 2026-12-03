import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, CheckCircle2, Lock, Save, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";
import { useClassSubjectOptions, useCreateModule } from "../hooks/useModules";
import { moduleFormSchema } from "../schemas/moduleSchema";
import {
	extractQuillReadState,
	type QuillReadState,
} from "../utils/quillReadState";
import { QuillEditor } from "./QuillEditor";

export const ModuleCreatePage: React.FC = () => {
	const navigate = useNavigate();
	const classSubjectOptionsQuery = useClassSubjectOptions();
	const createModuleMutation = useCreateModule();

	const classSubjectOptions = classSubjectOptionsQuery.data ?? [];

	const [title, setTitle] = useState("");
	const [classSubjectId, setClassSubjectId] = useState("");
	const effectiveClassSubjectId =
		classSubjectId || classSubjectOptions[0]?.id || "";
	const [displayOrder, setDisplayOrder] = useState<string>("1");
	const [isPublished, setIsPublished] = useState(false);
	const [isLocked, setIsLocked] = useState(false);
	const [contentHtml, setContentHtml] = useState("");
	const [readState, setReadState] = useState<QuillReadState>(() =>
		extractQuillReadState(""),
	);
	const [isReadOnlyPreview, setIsReadOnlyPreview] = useState(false);

	const [errors, setErrors] = useState<{
		title?: string;
		class_subject_id?: string;
		description?: string;
		display_order?: string;
	}>({});

	const handleCancel = () => {
		void navigate({ to: "/modules" });
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		const parsedOrder =
			displayOrder.trim() === "" ? null : Number.parseInt(displayOrder, 10);

		const nextErrors: typeof errors = {};

		const schemaCheck = moduleFormSchema.safeParse({
			title: title.trim(),
			class_subject_id: effectiveClassSubjectId,
			description: contentHtml,
			display_order:
				parsedOrder !== null && !Number.isNaN(parsedOrder) ? parsedOrder : null,
			is_published: isPublished,
			is_locked: isLocked,
		});

		if (!schemaCheck.success) {
			for (const issue of schemaCheck.error.issues) {
				const field = issue.path[0];
				if (field === "title") nextErrors.title = issue.message;
				if (field === "class_subject_id")
					nextErrors.class_subject_id = issue.message;
				if (field === "display_order") nextErrors.display_order = issue.message;
			}
		}

		if (
			parsedOrder !== null &&
			(Number.isNaN(parsedOrder) || parsedOrder < 1)
		) {
			nextErrors.display_order = "Urutan tampil harus berupa angka minimal 1";
		}

		// Validasi konten kosong berbasis readstate Quill
		const currentReadState = extractQuillReadState(contentHtml, readState.text);
		if (currentReadState.isEmpty) {
			nextErrors.description =
				"Konten modul wajib diisi dan tidak boleh kosong";
		}

		if (Object.keys(nextErrors).length > 0) {
			setErrors(nextErrors);
			return;
		}

		setErrors({});

		try {
			await createModuleMutation.mutateAsync({
				title: title.trim(),
				class_subject_id: effectiveClassSubjectId,
				description: contentHtml,
				display_order: parsedOrder,
				is_published: isPublished,
				is_locked: isLocked,
			});
			toast.success("Modul berhasil dibuat.");
			void navigate({ to: "/modules" });
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Gagal menyimpan modul.";
			toast.error(msg);
		}
	};

	return (
		<main className="min-h-[calc(100vh-4rem)] bg-[#f5f5f4] p-4 text-neutral-800 dark:bg-[#0e141f] dark:text-slate-100 sm:p-6">
			<div className="mx-auto max-w-6xl space-y-5">
				{/* Top Bar Boxy */}
				<header className="flex flex-col gap-3 border border-neutral-300 bg-white px-5 py-4 dark:border-slate-800 dark:bg-[#141b28] sm:flex-row sm:items-center sm:justify-between">
					<div className="flex items-start gap-3">
						<div className="flex size-9 shrink-0 items-center justify-center border border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
							<BookOpen className="size-4" />
						</div>
						<div>
							<p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500 dark:text-slate-400">
								MODUL & KONTEN PEMBELAJARAN
							</p>
							<h1 className="mt-0.5 text-lg font-bold tracking-tight text-neutral-900 dark:text-white sm:text-xl">
								Tambah Modul Pembelajaran
							</h1>
						</div>
					</div>

					<button
						type="button"
						onClick={handleCancel}
						className="inline-flex h-8.5 items-center gap-1.5 self-start border border-neutral-300 bg-neutral-50 px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800 sm:self-auto"
					>
						<ArrowLeft className="size-3.5" />
						<span>Kembali ke Daftar Modul</span>
					</button>
				</header>

				{/* Form 2 Kolom Boxy */}
				<form
					onSubmit={handleSubmit}
					noValidate
					className="grid grid-cols-1 gap-5 lg:grid-cols-12"
				>
					{/* Kolom Kiri (Utama): Judul + Quill Editor */}
					<div className="space-y-5 lg:col-span-8">
						{/* Panel Judul Modul */}
						<section className="border border-neutral-300 bg-white p-5 dark:border-slate-800 dark:bg-[#141b28]">
							<div className="mb-2 flex items-center justify-between">
								<label
									htmlFor="module-title-input"
									className="text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-slate-300"
								>
									Judul Modul <span className="text-rose-500">*</span>
								</label>
								<span className="text-[11px] tabular-nums text-neutral-400 dark:text-slate-500">
									{title.length} / 200
								</span>
							</div>
							<input
								id="module-title-input"
								type="text"
								maxLength={200}
								value={title}
								onChange={(e) => {
									setTitle(e.target.value);
									if (errors.title) {
										setErrors((prev) => ({ ...prev, title: undefined }));
									}
								}}
								placeholder="Contoh: Modul 1 - Pengantar Sistem & Struktur Data"
								className={`h-10 w-full border bg-neutral-50/70 px-3 text-sm text-neutral-900 placeholder:text-neutral-400 transition-colors focus:bg-white focus:outline-none dark:bg-[#0e141f] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-[#111824] ${
									errors.title
										? "border-rose-400 dark:border-rose-700"
										: "border-neutral-300 focus:border-neutral-500 dark:border-slate-700 dark:focus:border-slate-500"
								}`}
							/>
							{errors.title && (
								<p
									role="alert"
									className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
								>
									{errors.title}
								</p>
							)}
						</section>

						{/* Panel Quill Editor + Readstate */}
						<section className="border border-neutral-300 bg-white p-5 dark:border-slate-800 dark:bg-[#141b28]">
							<QuillEditor
								value={contentHtml}
								onChange={(html, nextState) => {
									setContentHtml(html);
									setReadState(nextState);
									if (!nextState.isEmpty && errors.description) {
										setErrors((prev) => ({ ...prev, description: undefined }));
									}
								}}
								onReadStateChange={setReadState}
								readOnly={isReadOnlyPreview}
								onToggleReadOnly={setIsReadOnlyPreview}
								error={errors.description}
							/>
						</section>
					</div>

					{/* Kolom Kanan (Sidebar): Metadata + Aksi Simpan/Batal */}
					<aside className="space-y-5 lg:col-span-4">
						{/* Panel Metadata */}
						<section className="border border-neutral-300 bg-white p-5 dark:border-slate-800 dark:bg-[#141b28]">
							<div className="border-b border-neutral-200 pb-3 dark:border-slate-800">
								<h2 className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-slate-200">
									Metadata Modul
								</h2>
								<p className="mt-0.5 text-[11px] text-neutral-500 dark:text-slate-400">
									Atur relasi mata pelajaran, urutan, dan visibilitas modul.
								</p>
							</div>

							<div className="mt-4 space-y-4">
								{/* Mata Pelajaran Kelas */}
								<div className="space-y-1.5">
									<label
										htmlFor="module-class-subject-select"
										className="block text-xs font-semibold text-neutral-700 dark:text-slate-300"
									>
										Mata Pelajaran Kelas{" "}
										<span className="text-rose-500">*</span>
									</label>
									<select
										id="module-class-subject-select"
						value={effectiveClassSubjectId}
										onChange={(e) => {
											setClassSubjectId(e.target.value);
											if (errors.class_subject_id) {
												setErrors((prev) => ({
													...prev,
													class_subject_id: undefined,
												}));
											}
										}}
										disabled={classSubjectOptionsQuery.isPending}
										className={`h-9 w-full border bg-neutral-50 px-2.5 text-xs text-neutral-800 focus:outline-none dark:bg-[#0e141f] dark:text-slate-200 ${
											errors.class_subject_id
												? "border-rose-400 dark:border-rose-700"
												: "border-neutral-300 focus:border-neutral-500 dark:border-slate-700 dark:focus:border-slate-500"
										}`}
									>
										<option value="">
											{classSubjectOptionsQuery.isPending
												? "Memuat mata pelajaran..."
												: "-- Pilih Mata Pelajaran --"}
										</option>
										{classSubjectOptions.map((opt) => (
											<option key={opt.id} value={opt.id}>
												{opt.label}
											</option>
										))}
									</select>
									{errors.class_subject_id && (
										<p
											role="alert"
											className="text-xs font-medium text-rose-600 dark:text-rose-400"
										>
											{errors.class_subject_id}
										</p>
									)}
								</div>

								{/* Urutan Tampil */}
								<div className="space-y-1.5">
									<label
										htmlFor="module-display-order-input"
										className="block text-xs font-semibold text-neutral-700 dark:text-slate-300"
									>
										Urutan Tampil (Bab)
									</label>
									<input
										id="module-display-order-input"
										type="number"
										min={1}
										value={displayOrder}
										onChange={(e) => {
											setDisplayOrder(e.target.value);
											if (errors.display_order) {
												setErrors((prev) => ({
													...prev,
													display_order: undefined,
												}));
											}
										}}
										className="h-9 w-full border border-neutral-300 bg-neutral-50 px-3 text-xs text-neutral-800 focus:border-neutral-500 focus:outline-none dark:border-slate-700 dark:bg-[#0e141f] dark:text-slate-200"
									/>
									{errors.display_order && (
										<p
											role="alert"
											className="text-xs font-medium text-rose-600 dark:text-rose-400"
										>
											{errors.display_order}
										</p>
									)}
								</div>

								{/* Status Publikasi */}
								<label
									htmlFor="module-publish-checkbox"
									className="flex cursor-pointer items-start justify-between gap-3 border border-neutral-200 bg-neutral-50/70 p-3 transition-colors hover:bg-neutral-100/70 dark:border-slate-800 dark:bg-[#0e141f] dark:hover:bg-slate-800/40"
								>
									<div className="flex items-start gap-2.5">
										<CheckCircle2 className="mt-0.5 size-4 shrink-0 text-neutral-500 dark:text-slate-400" />
										<div>
											<span className="block text-xs font-semibold text-neutral-800 dark:text-slate-200">
												Terbitkan Modul
											</span>
											<span className="block text-[11px] text-neutral-500 dark:text-slate-400">
												{isPublished
													? "Langsung terlihat oleh siswa"
													: "Simpan sebagai draf terlebih dahulu"}
											</span>
										</div>
									</div>
									<input
										id="module-publish-checkbox"
										type="checkbox"
										checked={isPublished}
										onChange={(e) => setIsPublished(e.target.checked)}
										className="mt-0.5 size-4 accent-neutral-800 dark:accent-slate-300"
									/>
								</label>

								{/* Status Kunci */}
								<label
									htmlFor="module-lock-checkbox"
									className="flex cursor-pointer items-start justify-between gap-3 border border-neutral-200 bg-neutral-50/70 p-3 transition-colors hover:bg-neutral-100/70 dark:border-slate-800 dark:bg-[#0e141f] dark:hover:bg-slate-800/40"
								>
									<div className="flex items-start gap-2.5">
										<Lock className="mt-0.5 size-4 shrink-0 text-neutral-500 dark:text-slate-400" />
										<div>
											<span className="block text-xs font-semibold text-neutral-800 dark:text-slate-200">
												Kunci Akses Modul
											</span>
											<span className="block text-[11px] text-neutral-500 dark:text-slate-400">
												{isLocked
													? "Akses siswa dikunci sementara"
													: "Siswa dapat mengakses jika diterbitkan"}
											</span>
										</div>
									</div>
									<input
										id="module-lock-checkbox"
										type="checkbox"
										checked={isLocked}
										onChange={(e) => setIsLocked(e.target.checked)}
										className="mt-0.5 size-4 accent-neutral-800 dark:accent-slate-300"
									/>
								</label>
							</div>
						</section>

						{/* Panel Ringkasan Readstate & Aksi */}
						<section className="border border-neutral-300 bg-white p-5 dark:border-slate-800 dark:bg-[#141b28]">
							<div className="mb-4 space-y-1.5 border border-neutral-200 bg-neutral-50 p-3 text-xs dark:border-slate-800 dark:bg-[#0e141f]">
								<div className="flex items-center justify-between">
									<span className="text-neutral-500 dark:text-slate-400">
										Status Konten
									</span>
									<span
										className={`font-semibold ${
											readState.isEmpty
												? "text-amber-700 dark:text-amber-400"
												: "text-emerald-700 dark:text-emerald-400"
										}`}
									>
										{readState.isEmpty ? "Kosong" : "Siap Disimpan"}
									</span>
								</div>
								<div className="flex items-center justify-between">
									<span className="text-neutral-500 dark:text-slate-400">
										Ringkasan
									</span>
									<span className="font-medium text-neutral-700 dark:text-slate-200">
										{readState.wordCount} kata • {readState.charCount} karakter
									</span>
								</div>
							</div>

							<div className="flex flex-col gap-2">
								<button
									type="submit"
									disabled={createModuleMutation.isPending}
									className="inline-flex h-9 w-full items-center justify-center gap-2 border border-neutral-900 bg-neutral-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
								>
									<Save className="size-3.5" />
									<span>
										{createModuleMutation.isPending
											? "Menyimpan..."
											: "Simpan Modul"}
									</span>
								</button>

								<button
									type="button"
									onClick={handleCancel}
									disabled={createModuleMutation.isPending}
									className="inline-flex h-9 w-full items-center justify-center gap-2 border border-neutral-300 bg-white px-4 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800/60"
								>
									<X className="size-3.5" />
									<span>Batal</span>
								</button>
							</div>
						</section>
					</aside>
				</form>
			</div>
		</main>
	);
};
