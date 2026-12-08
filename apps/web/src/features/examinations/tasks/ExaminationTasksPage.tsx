import { useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	CheckCircle2,
	ChevronLeft,
	ChevronRight,
	ClipboardList,
	Edit2,
	FileEdit,
	FileText,
	Paperclip,
	Plus,
	RotateCcw,
	Search,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useDebounce } from "@/hooks/useDebounce";
import { ApiError } from "@/lib/api";
import { openExaminationTaskFileApi } from "./api";
import { DeleteExaminationTaskDialog } from "./DeleteExaminationTaskDialog";
import { ExaminationTaskDialog } from "./ExaminationTaskDialog";
import {
	useCreateExaminationTask,
	useDeleteExaminationTask,
	useExaminationDetail,
	useExaminationTaskAssignmentTypes,
	useExaminationTasks,
	useToggleExaminationTaskPublish,
	useUpdateExaminationTask,
} from "./hooks";
import type {
	ExaminationTask,
	ExaminationTaskFile,
	ExaminationTaskInput,
	ExaminationTaskPublishFilter,
} from "./types";

interface ExaminationTasksPageProps {
	examinationId: string;
}

function errorMessage(error: unknown) {
	return error instanceof ApiError
		? error.message
		: error instanceof Error
			? error.message
			: "Terjadi kesalahan. Silakan coba lagi.";
}

function formatDate(value: string | null) {
	return value
		? new Intl.DateTimeFormat("id-ID", {
				dateStyle: "medium",
				timeStyle: "short",
			}).format(new Date(value))
		: "-";
}

function buildPaginationItems(
	currentPage: number,
	totalPages: number,
): Array<number | "ellipsis"> {
	if (totalPages <= 7) {
		return Array.from({ length: totalPages }, (_, index) => index + 1);
	}
	const items: Array<number | "ellipsis"> = [1];
	const windowStart = Math.max(2, currentPage - 1);
	const windowEnd = Math.min(totalPages - 1, currentPage + 1);

	if (windowStart > 2) items.push("ellipsis");
	for (let p = windowStart; p <= windowEnd; p += 1) {
		items.push(p);
	}
	if (windowEnd < totalPages - 1) items.push("ellipsis");
	items.push(totalPages);
	return items;
}

export function ExaminationTasksPage({
	examinationId,
}: ExaminationTasksPageProps) {
	const navigate = useNavigate();
	const [search, setSearch] = useState("");
	const [isPublishedFilter, setIsPublishedFilter] =
		useState<ExaminationTaskPublishFilter>("");
	const [assignmentTypeId, setAssignmentTypeId] = useState("");
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState(10);
	const [editing, setEditing] = useState<ExaminationTask | null | undefined>(
		undefined,
	);
	const [deleting, setDeleting] = useState<ExaminationTask | null>(null);

	const debouncedSearch = useDebounce(search, 350);
	const examQuery = useExaminationDetail(examinationId);
	const taskTypesQuery = useExaminationTaskAssignmentTypes();
	const tasksQuery = useExaminationTasks(examinationId, {
		page,
		limit,
		search: debouncedSearch,
		isPublished: isPublishedFilter,
		assignmentTypeId: assignmentTypeId || undefined,
	});

	const createMutation = useCreateExaminationTask(examinationId);
	const updateMutation = useUpdateExaminationTask(examinationId);
	const toggleMutation = useToggleExaminationTaskPublish(examinationId);
	const deleteMutation = useDeleteExaminationTask(examinationId);

	const exam = examQuery.data;
	const rows = tasksQuery.data?.data ?? [];
	const stats = tasksQuery.data?.stats ?? { total: 0, published: 0, draft: 0 };
	const meta = tasksQuery.data?.meta ?? {
		totalData: 0,
		totalPages: 0,
		currentPage: page,
		perPage: limit,
	};

	const handleSave = async (input: ExaminationTaskInput) => {
		try {
			if (editing) {
				await updateMutation.mutateAsync({ taskId: editing.id, input });
				toast.success("Tugas ujian berhasil diperbarui.");
			} else {
				await createMutation.mutateAsync(input);
				toast.success("Tugas ujian berhasil ditambahkan.");
			}
			setEditing(undefined);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const handleTogglePublish = async (
		task: ExaminationTask,
		checked: boolean,
	) => {
		try {
			await toggleMutation.mutateAsync({
				taskId: task.id,
				isPublished: checked,
			});
			toast.success(
				checked
					? "Tugas ujian berhasil dipublikasikan."
					: "Tugas ujian dikembalikan ke Draft.",
			);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const handleDelete = async () => {
		if (!deleting) return;
		try {
			await deleteMutation.mutateAsync(deleting.id);
			setDeleting(null);
			toast.success("Tugas ujian berhasil dihapus.");
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const handleOpenFile = async (file: ExaminationTaskFile) => {
		try {
			await openExaminationTaskFileApi(file);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const totalPages = Math.max(1, meta.totalPages);
	const currentPage = Math.min(
		Math.max(1, meta.currentPage || page),
		totalPages,
	);
	const rangeStart =
		meta.totalData === 0 ? 0 : (currentPage - 1) * (meta.perPage || limit) + 1;
	const rangeEnd = Math.min(
		currentPage * (meta.perPage || limit),
		meta.totalData,
	);
	const paginationItems = buildPaginationItems(currentPage, totalPages);
	const hasFilter = Boolean(search || isPublishedFilter || assignmentTypeId);
	const assignmentTypes = taskTypesQuery.data ?? [];
	const assignmentTypesError = taskTypesQuery.error
		? errorMessage(taskTypesQuery.error)
		: null;

	const resetFilters = () => {
		setSearch("");
		setIsPublishedFilter("");
		setAssignmentTypeId("");
		setPage(1);
	};

	return (
		<main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100 sm:p-6">
			<div className="mx-auto max-w-7xl space-y-4">
				{/* Back Navigation */}
				<div>
					<Button
						type="button"
						variant="ghost"
						onClick={() => void navigate({ to: "/examinations" })}
						className="h-8 gap-1.5 rounded-lg px-2 text-xs text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
					>
						<ArrowLeft className="size-3.5" />
						<span>Kembali ke Daftar Ujian</span>
					</Button>
				</div>

				{/* Header & Examination Info Card */}
				<div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-[#111927] sm:flex-row sm:items-center">
					<div className="flex items-start gap-3">
						<div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-500/40 dark:bg-blue-950/40 dark:text-blue-400">
							<ClipboardList className="size-6" />
						</div>
						<div className="space-y-1">
							<span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
								KELOLA TUGAS UJIAN
							</span>
							<h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
								{exam?.title ?? "Memuat informasi ujian..."}
							</h1>
							<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
								<span>
									{exam?.classSubject?.subject?.name ?? "-"} •{" "}
									{exam?.classSubject?.class?.name ?? "-"}
								</span>
								<span>Jadwal: {formatDate(exam?.examinationDate ?? null)}</span>
								<span>Durasi: {exam?.duration ?? "-"} menit</span>
								<span>Nilai Maks.: {exam?.maximumScore ?? "-"}</span>
							</div>
						</div>
					</div>

					<Button
						type="button"
						onClick={() => setEditing(null)}
						className="shrink-0 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-md shadow-blue-600/20 hover:bg-blue-500"
					>
						<Plus className="size-3.5" />
						<span>Tambah Tugas Ujian</span>
					</Button>
				</div>

				{/* 3 Stat Cards */}
				<div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
					<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
						<div className="flex items-center justify-between">
							<span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
								TOTAL TUGAS UJIAN
							</span>
							<div className="flex size-7 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-500/30 dark:bg-blue-950/50 dark:text-blue-400">
								<FileText className="size-4" />
							</div>
						</div>
						<div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
							{stats.total}
						</div>
						<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
							Seluruh tugas pada ujian ini
						</p>
					</div>

					<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
						<div className="flex items-center justify-between">
							<span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
								DIPUBLIKASIKAN
							</span>
							<div className="flex size-7 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-400">
								<CheckCircle2 className="size-4" />
							</div>
						</div>
						<div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
							{stats.published}
						</div>
						<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
							Sudah tampil untuk siswa
						</p>
					</div>

					<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
						<div className="flex items-center justify-between">
							<span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
								DRAFT / BELUM RILIS
							</span>
							<div className="flex size-7 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-500/30 dark:bg-amber-950/50 dark:text-amber-400">
								<FileEdit className="size-4" />
							</div>
						</div>
						<div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
							{stats.draft}
						</div>
						<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
							Tersimpan aman sebelum dipublikasikan
						</p>
					</div>
				</div>

				{/* Compact Filter Bar */}
				<div className="flex flex-wrap items-end gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
					<div className="min-w-[220px] flex-1">
						<label
							htmlFor="exam_task_search"
							className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
						>
							Pencarian Tugas
						</label>
						<div className="relative">
							<Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
							<Input
								id="exam_task_search"
								value={search}
								onChange={(event) => {
									setSearch(event.target.value);
									setPage(1);
								}}
								placeholder="Cari judul atau instruksi tugas ujian..."
								className="h-10 w-full rounded-xl border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus-visible:ring-0 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200 dark:placeholder:text-slate-500"
							/>
						</div>
					</div>

					<div className="w-full sm:w-52">
						<label
							htmlFor="exam_task_publish_filter"
							className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
						>
							Status Publikasi
						</label>
						<Select
							id="exam_task_publish_filter"
							value={isPublishedFilter}
							onChange={(event) => {
								setIsPublishedFilter(
									event.target.value as ExaminationTaskPublishFilter,
								);
								setPage(1);
							}}
							className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200"
						>
							<option value="">Semua Status</option>
							<option value="true">Dipublikasikan</option>
							<option value="false">Draft</option>
						</Select>
					</div>

					<div className="w-full sm:w-52">
						<label
							htmlFor="exam_task_assignment_type_filter"
							className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
						>
							Jenis Tugas
						</label>
						<Select
							id="exam_task_assignment_type_filter"
							value={assignmentTypeId}
							disabled={taskTypesQuery.isPending || taskTypesQuery.isError}
							onChange={(event) => {
								setAssignmentTypeId(event.target.value);
								setPage(1);
							}}
							className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200"
						>
							<option value="">Semua jenis tugas</option>
							{assignmentTypes.map((typeOption) => (
								<option key={typeOption.id} value={typeOption.id}>
									{typeOption.name}
								</option>
							))}
						</Select>
					</div>

					{(hasFilter || taskTypesQuery.isPending || taskTypesQuery.isError) && (
						<div className="flex items-end gap-2">
							<button
								type="button"
								onClick={resetFilters}
								disabled={!hasFilter}
								aria-label="Reset Filter"
								title="Reset seluruh filter"
								className="flex size-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-950/50"
							>
								<RotateCcw className="size-4" />
							</button>
						</div>
					)}
				</div>

				{taskTypesQuery.isPending && (
					<p className="text-xs text-slate-500">Memuat jenis tugas...</p>
				)}
				{taskTypesQuery.isError && (
					<div className="flex flex-wrap items-center gap-2 text-xs text-rose-600">
						<span>{assignmentTypesError}</span>
						<Button variant="outline" size="sm" onClick={() => void taskTypesQuery.refetch()}>
							Coba lagi
						</Button>
					</div>
				)}
				{taskTypesQuery.isSuccess && assignmentTypes.length === 0 && (
					<p className="text-xs text-slate-500">
						Belum ada jenis tugas. Tambahkan dulu di halaman{" "}
						<a className="text-blue-600 underline" href="/assignment-types">
							Jenis Tugas
						</a>.
					</p>
				)}

				{/* Table Card + Integrated Pagination */}
				<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
					<div className="overflow-x-auto">
						{tasksQuery.isPending ? (
							<div className="space-y-3 p-6">
								{[1, 2, 3].map((item) => (
									<div
										key={item}
										className="h-10 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
									/>
								))}
							</div>
						) : tasksQuery.isError ? (
							<div className="p-12 text-center text-rose-600 dark:text-rose-400">
								<p>{errorMessage(tasksQuery.error)}</p>
								<Button
									variant="outline"
									className="mt-3"
									onClick={() => void tasksQuery.refetch()}
								>
									Coba lagi
								</Button>
							</div>
						) : rows.length === 0 ? (
							<div className="flex flex-col items-center justify-center p-12 text-center">
								<ClipboardList className="size-10 text-slate-400 dark:text-slate-600" />
								<h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
									Belum ada tugas ujian
								</h3>
								<p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
									{hasFilter
										? "Tugas tidak ditemukan. Coba ubah atau reset filter."
										: "Tambahkan tugas atau berkas soal untuk ujian ini."}
								</p>
								{!search && !isPublishedFilter && (
									<Button
										type="button"
										onClick={() => setEditing(null)}
										className="mt-4 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500"
									>
										<Plus className="size-3.5" />
										<span>Tambah Tugas Pertama</span>
									</Button>
								)}
							</div>
						) : (
							<table className="w-full min-w-[920px] text-left text-xs">
								<thead className="border-b border-slate-200 bg-slate-100/80 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-[#080d18] dark:text-slate-400">
									<tr>
										<th className="px-4 py-3">Judul &amp; Instruksi</th>
										<th className="px-4 py-3">Jenis Tugas</th>
										<th className="px-4 py-3">Berkas Soal</th>
										<th className="px-4 py-3">Jadwal &amp; Durasi</th>
										<th className="px-4 py-3">Nilai Maks.</th>
										<th className="px-4 py-3">Status Publikasi</th>
										<th className="px-4 py-3 text-right">Aksi</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-slate-100 text-slate-700 dark:divide-slate-800/60 dark:text-slate-300">
									{rows.map((row) => (
										<tr
											key={row.id}
											className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
										>
											<td className="max-w-[300px] px-4 py-3">
												<p className="font-semibold text-slate-900 dark:text-white">
													{row.title}
												</p>
												<p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
													{row.instructions || "Tidak ada instruksi tambahan."}
												</p>
											</td>
											<td className="px-4 py-3">
												{row.assignmentType?.name ? (
													<span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700/70 dark:bg-slate-800/70 dark:text-slate-200">
														{row.assignmentType.name}
													</span>
												) : (
													<span className="text-[11px] text-slate-400 dark:text-slate-500">
														-
													</span>
												)}
											</td>
											<td className="px-4 py-3">
												{row.file ? (
													<button
														type="button"
														onClick={() => {
															if (row.file) void handleOpenFile(row.file);
														}}
														className="inline-flex max-w-[200px] items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/60"
													>
														<Paperclip className="size-3 shrink-0" />
														<span className="truncate">
															{row.file.originalName}
														</span>
													</button>
												) : (
													<span className="text-[11px] text-slate-400 dark:text-slate-500">
														Tanpa lampiran
													</span>
												)}
											</td>
											<td className="px-4 py-3">
												<p>{formatDate(row.scheduledAt ?? row.dueDate)}</p>
												{row.durationMinutes ? (
													<p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
														{row.durationMinutes} menit
													</p>
												) : null}
											</td>
											<td className="px-4 py-3">{row.maximumScore ?? "-"}</td>
											<td className="px-4 py-3">
												<div className="flex items-center gap-2">
													<Switch
														aria-label={`Ubah status publikasi ${row.title}`}
														checked={row.isPublished}
														disabled={toggleMutation.isPending}
														onCheckedChange={(checked) =>
															void handleTogglePublish(row, checked)
														}
													/>
													<span
														className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
															row.isPublished
																? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-400"
																: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-950/50 dark:text-amber-300"
														}`}
													>
														{row.isPublished ? "Publik" : "Draft"}
													</span>
												</div>
											</td>
											<td className="px-4 py-3 text-right whitespace-nowrap">
												<Button
													variant="outline"
													size="sm"
													onClick={() => setEditing(row)}
													className="h-8 rounded-lg border-slate-200 bg-white px-2.5 text-xs text-slate-700 hover:bg-slate-50 dark:border-slate-700/70 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-700"
												>
													<Edit2 className="size-3.5" />
													Ubah
												</Button>
												<Button
													variant="outline"
													size="sm"
													onClick={() => setDeleting(row)}
													className="ml-2 h-8 rounded-lg border-rose-200 bg-rose-50/70 px-2.5 text-xs text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-950/50"
												>
													<Trash2 className="size-3.5" />
													Hapus
												</Button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</div>

					{meta.totalData > 0 && (
						<div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 sm:flex-row dark:border-slate-800/80 dark:text-slate-400">
							<div>
								Menampilkan{" "}
								<strong className="font-semibold text-slate-800 dark:text-slate-200">
									{rangeStart}–{rangeEnd}
								</strong>{" "}
								dari{" "}
								<strong className="font-semibold text-slate-800 dark:text-slate-200">
									{meta.totalData}
								</strong>{" "}
								data
							</div>

							<div className="flex flex-wrap items-center gap-2">
								<Select
									aria-label="Ukuran halaman tugas ujian"
									value={String(limit)}
									onChange={(event) => {
										setLimit(Number(event.target.value));
										setPage(1);
									}}
									className="h-8 w-auto rounded-lg border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200"
								>
									<option value="10">10 / hal</option>
									<option value="25">25 / hal</option>
									<option value="50">50 / hal</option>
								</Select>

								<button
									type="button"
									aria-label="Halaman sebelumnya"
									disabled={currentPage <= 1}
									onClick={() => setPage((value) => Math.max(1, value - 1))}
									className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-300 dark:hover:bg-slate-800"
								>
									<ChevronLeft className="size-3.5" />
								</button>

								{paginationItems.map((item, idx) =>
									item === "ellipsis" ? (
										<span
											key={`ellipsis-${idx < paginationItems.length / 2 ? "start" : "end"}`}
											className="px-1.5 text-slate-400 dark:text-slate-500"
										>
											...
										</span>
									) : (
										<button
											key={item}
											type="button"
											aria-current={item === currentPage ? "page" : undefined}
											onClick={() => setPage(item)}
											className={`flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-xs transition-colors ${
												item === currentPage
													? "border-blue-600 bg-blue-600 font-semibold text-white"
													: "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-300 dark:hover:bg-slate-800"
											}`}
										>
											{item}
										</button>
									),
								)}

								<button
									type="button"
									aria-label="Halaman berikutnya"
									disabled={currentPage >= totalPages}
									onClick={() =>
										setPage((value) => Math.min(totalPages, value + 1))
									}
									className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-300 dark:hover:bg-slate-800"
								>
									<ChevronRight className="size-3.5" />
								</button>
							</div>
						</div>
					)}
				</div>

				<ExaminationTaskDialog
					open={editing !== undefined}
					item={editing}
					assignmentTypes={assignmentTypes}
					assignmentTypesLoading={taskTypesQuery.isPending}
					assignmentTypesError={assignmentTypesError}
					assignmentTypesEmpty={taskTypesQuery.isSuccess && assignmentTypes.length === 0}
					assignmentTypesRetry={() => void taskTypesQuery.refetch()}
					isSaving={createMutation.isPending || updateMutation.isPending}
					onClose={() => setEditing(undefined)}
					onSave={handleSave}
				/>

				<DeleteExaminationTaskDialog
					item={deleting}
					isDeleting={deleteMutation.isPending}
					onClose={() => setDeleting(null)}
					onConfirm={handleDelete}
				/>
			</div>
		</main>
	);
}
