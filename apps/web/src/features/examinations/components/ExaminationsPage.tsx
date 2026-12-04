import { useNavigate } from "@tanstack/react-router";
import {
	CalendarDays,
	ChevronLeft,
	ChevronRight,
	Edit2,
	FileText,
	Layers,
	Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useAcademicYears } from "@/features/academic-years/hooks/useAcademicYears";
import { useAssignmentTypes } from "@/features/assignment-types/hooks/useAssignmentTypes";
import { useClassSubjects } from "@/features/class-subject/hooks/useClassSubjects";
import { useClasses } from "@/features/classes/hooks/useClasses";
import { useDebounce } from "@/hooks/useDebounce";
import { ApiError } from "@/lib/api";
import {
	useCreateExamination,
	useDeleteExamination,
	useExaminationStats,
	useExaminations,
	useUpdateExamination,
} from "../hooks/useExaminations";
import type { ExaminationFormValues } from "../schemas/examinationSchema";
import type {
	Examination,
	ExaminationClassSubjectOption,
	ExaminationStatusFilter,
} from "../types";
import { DeleteExaminationDialog } from "./DeleteExaminationDialog";
import { ExaminationDialog } from "./ExaminationDialog";
import { ExaminationFilter } from "./examination-filter";
import { ExaminationHeader } from "./examination-header";
import { ExaminationStats } from "./examination-stats";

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

export function ExaminationsPage() {
	const navigate = useNavigate();
	const [search, setSearch] = useState("");
	const [academicYearId, setAcademicYearId] = useState("");
	const [classId, setClassId] = useState("");
	const [subjectId, setSubjectId] = useState("");
	const [assignmentTypeId, setAssignmentTypeId] = useState("");
	const [status, setStatus] = useState<ExaminationStatusFilter>("");
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState(10);
	const [editing, setEditing] = useState<Examination | null | undefined>(
		undefined,
	);
	const [deleting, setDeleting] = useState<Examination | null>(null);
	const [fieldError, setFieldError] = useState<{
		field: string;
		message: string;
	} | null>(null);

	const debouncedSearch = useDebounce(search, 400);
	const academicYearsQuery = useAcademicYears();
	const classesQuery = useClasses({ page: 1, limit: 100 });
	const classSubjectsQuery = useClassSubjects({ page: 1, limit: 100 });
	const typesQuery = useAssignmentTypes();
	const statsQuery = useExaminationStats();

	const listQuery = useExaminations({
		page,
		limit,
		search: debouncedSearch,
		academicYearId: academicYearId || undefined,
		activeAcademicYearsOnly: !academicYearId,
		classId: classId || undefined,
		subjectId: subjectId || undefined,
		assignmentTypeId: assignmentTypeId || undefined,
		status: status || undefined,
	});

	const createMutation = useCreateExamination();
	const updateMutation = useUpdateExamination();
	const deleteMutation = useDeleteExamination();

	const rows = listQuery.data?.data ?? [];
	const meta = listQuery.data?.meta ?? {
		totalData: 0,
		totalPages: 0,
		currentPage: page,
		perPage: limit,
	};

	const academicYears = academicYearsQuery.data ?? [];
	const allClasses = classesQuery.data?.data ?? [];

	const activeAcademicYearIds = useMemo(
		() =>
			new Set(academicYears.filter((ay) => ay.is_active).map((ay) => ay.id)),
		[academicYears],
	);

	const filteredClasses = useMemo(() => {
		if (academicYearId) {
			return allClasses.filter(
				(cls) => cls.academic_year_id === academicYearId,
			);
		}
		if (activeAcademicYearIds.size > 0) {
			return allClasses.filter(
				(cls) =>
					activeAcademicYearIds.has(cls.academic_year_id) ||
					Boolean(cls.academic_year?.is_active),
			);
		}
		return allClasses;
	}, [allClasses, academicYearId, activeAcademicYearIds]);

	const allClassSubjectOptions = useMemo<ExaminationClassSubjectOption[]>(
		() =>
			classSubjectsQuery.data?.data.map((item) => ({
				id: item.id,
				label: `${item.class?.name ?? "-"} - ${item.subject?.name ?? "-"} (${item.academic_year?.academic_year ?? "-"})`,
				classId: item.class_id,
				subjectId: item.subject_id ?? item.subject?.id,
				subjectName: item.subject?.name ?? "-",
				academicYearId: item.academic_year_id,
				isActiveAcademicYear: Boolean(item.academic_year?.is_active),
			})) ?? [],
		[classSubjectsQuery.data],
	);

	const filteredSubjectOptions = useMemo(() => {
		const seen = new Map<string, string>();
		for (const item of allClassSubjectOptions) {
			if (academicYearId) {
				if (item.academicYearId && item.academicYearId !== academicYearId) {
					continue;
				}
			} else if (activeAcademicYearIds.size > 0 && item.academicYearId) {
				const matchesActive =
					activeAcademicYearIds.has(item.academicYearId) ||
					Boolean(item.isActiveAcademicYear);
				if (!matchesActive) continue;
			}
			if (classId && item.classId !== classId) {
				continue;
			}
			const sid = item.subjectId;
			const sname = item.subjectName;
			if (sid && sname && !seen.has(sid)) {
				seen.set(sid, sname);
			}
		}
		return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
	}, [allClassSubjectOptions, academicYearId, classId, activeAcademicYearIds]);

	const hasFilter = Boolean(
		search ||
			academicYearId ||
			classId ||
			subjectId ||
			assignmentTypeId ||
			status,
	);

	const handleAcademicYearChange = (value: string) => {
		setAcademicYearId(value);
		setClassId("");
		setSubjectId("");
		setPage(1);
	};

	const handleClassChange = (value: string) => {
		setClassId(value);
		setSubjectId("");
		setPage(1);
	};

	const handleSave = async (values: ExaminationFormValues) => {
		setFieldError(null);
		try {
			if (editing) {
				await updateMutation.mutateAsync({
					id: editing.id,
					input: {
						classSubjectId: values.classSubjectId,
						title: values.title,
						description: values.description || undefined,
					},
				});
				setEditing(undefined);
				toast.success("Ujian berhasil diperbarui.");
			} else if (values.isBulkMode) {
				const res = await createMutation.mutateAsync({
					applyToAllClasses: true,
					academicYearId: values.academicYearId || "all",
					subjectId: values.subjectId,
					title: values.title,
					description: values.description || undefined,
				});
				setEditing(undefined);
				if (res && "createdCount" in res) {
					toast.success(
						`Berhasil menambahkan ujian untuk ${res.createdCount} kelas.`,
					);
				} else {
					toast.success("Ujian berhasil ditambahkan.");
				}
			} else {
				await createMutation.mutateAsync({
					classSubjectId: values.classSubjectId,
					title: values.title,
					description: values.description || undefined,
				});
				setEditing(undefined);
				toast.success("Ujian berhasil ditambahkan.");
			}
		} catch (error) {
			if (
				error instanceof ApiError &&
				error.status === 400 &&
				error.fieldErrors[0]
			) {
				setFieldError(error.fieldErrors[0]);
			} else {
				toast.error(errorMessage(error));
			}
		}
	};

	const handleDelete = async () => {
		if (!deleting) return;
		try {
			await deleteMutation.mutateAsync(deleting.id);
			setDeleting(null);
			toast.success("Ujian berhasil dihapus.");
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const resetFilters = () => {
		setAcademicYearId("");
		setClassId("");
		setSubjectId("");
		setAssignmentTypeId("");
		setStatus("");
		setSearch("");
		setPage(1);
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

	return (
		<main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100 sm:p-6">
			<div className="mx-auto max-w-7xl space-y-4">
				<ExaminationHeader
					onAdd={() => {
						setFieldError(null);
						setEditing(null);
					}}
				/>

				<ExaminationStats
					stats={statsQuery.data}
					isLoading={statsQuery.isPending}
					isError={statsQuery.isError}
				/>

				<ExaminationFilter
					search={search}
					academicYearId={academicYearId}
					classId={classId}
					subjectId={subjectId}
					assignmentTypeId={assignmentTypeId}
					status={status}
					academicYears={academicYears}
					classes={filteredClasses}
					subjects={filteredSubjectOptions}
					assignmentTypes={typesQuery.data ?? []}
					onSearch={(value) => {
						setSearch(value);
						setPage(1);
					}}
					onAcademicYear={handleAcademicYearChange}
					onClass={handleClassChange}
					onSubject={(value) => {
						setSubjectId(value);
						setPage(1);
					}}
					onAssignmentType={(value) => {
						setAssignmentTypeId(value);
						setPage(1);
					}}
					onStatus={(value) => {
						setStatus(value);
						setPage(1);
					}}
					onReset={resetFilters}
				/>

				<section className="space-y-3">
					<div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800/80">
						<div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
							<Layers className="size-4 text-blue-600 dark:text-blue-400" />
							<span>DAFTAR UJIAN</span>
						</div>
						<span className="text-[11px] text-slate-500 dark:text-slate-400">
							Klik ubah untuk mengedit jadwal dan informasi ujian
						</span>
					</div>

					<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
						<div className="overflow-x-auto">
							{listQuery.isPending ? (
								<div className="space-y-3 p-6">
									{[1, 2, 3, 4].map((item) => (
										<div
											key={item}
											className="h-10 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
										/>
									))}
								</div>
							) : listQuery.isError ? (
								<div className="p-12 text-center text-rose-600 dark:text-rose-400">
									<p>{errorMessage(listQuery.error)}</p>
									<Button
										variant="outline"
										className="mt-3"
										onClick={() => void listQuery.refetch()}
									>
										Coba lagi
									</Button>
								</div>
							) : rows.length === 0 ? (
								<div className="flex flex-col items-center justify-center p-10 text-center">
									<CalendarDays className="size-10 text-slate-400 dark:text-slate-600" />
									<h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
										Belum ada ujian
									</h3>
									<p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
										{hasFilter
											? "Belum ada data ujian untuk filter yang dipilih."
											: "Belum ada data ujian. Klik tombol Tambah Ujian untuk membuat ujian baru."}
									</p>
								</div>
							) : (
								<table className="w-full min-w-[950px] text-left text-xs">
									<thead className="border-b border-slate-200 bg-slate-100/80 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-[#080d18] dark:text-slate-400">
										<tr>
											<th className="px-4 py-3">Judul</th>
											<th className="px-4 py-3">Mata Pelajaran</th>
											<th className="px-4 py-3">Jenis</th>
											<th className="px-4 py-3">Tanggal</th>
											<th className="px-4 py-3">Durasi</th>
											<th className="px-4 py-3">Nilai Maks.</th>
											<th className="px-4 py-3 text-right">Aksi</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-slate-100 text-slate-700 dark:divide-slate-800/60 dark:text-slate-300">
										{rows.map((row) => (
											<tr
												key={row.id}
												className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
											>
												<td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
													{row.title}
												</td>
												<td className="px-4 py-3">
													<span className="font-medium text-slate-900 dark:text-slate-100">
														{row.classSubject?.subject?.name ?? "-"}
													</span>{" "}
													<span className="text-slate-500 dark:text-slate-400">
														- {row.classSubject?.class?.name ?? "-"}
													</span>
													<br />
													<span className="text-[11px] text-slate-500 dark:text-slate-400">
														{row.classSubject?.academic_year?.academic_year ??
															"-"}
													</span>
												</td>
												<td className="px-4 py-3">
													{row.assignmentType?.name ?? "-"}
												</td>
												<td className="px-4 py-3">
													{formatDate(row.examinationDate)}
												</td>
												<td className="px-4 py-3">
													{row.duration ?? "-"} menit
												</td>
												<td className="px-4 py-3">{row.maximumScore ?? "-"}</td>
												<td className="px-4 py-3 text-right whitespace-nowrap">
													<Button
														variant="outline"
														size="sm"
														onClick={() =>
															void navigate({
																to: "/examinations/$examinationId/tasks",
																params: { examinationId: row.id },
															})
														}
														className="h-8 rounded-lg border-blue-200 bg-blue-50/70 px-2.5 text-xs text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/50"
													>
														<FileText className="size-3.5" />
														<span>Kelola Tugas</span>
														{(row._count?.tasks ?? 0) > 0 && (
															<span className="ml-1 inline-flex min-w-4 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-semibold text-white">
																{row._count?.tasks}
															</span>
														)}
													</Button>
													<Button
														variant="outline"
														size="sm"
														onClick={() => {
															setFieldError(null);
															setEditing(row);
														}}
														className="ml-2 h-8 rounded-lg border-slate-200 bg-white px-2.5 text-xs text-slate-700 hover:bg-slate-50 dark:border-slate-700/70 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-700"
													>
														<Edit2 className="size-3.5" />
														Ubah
													</Button>
													<Button
														variant="outline"
														size="sm"
														className="ml-2 h-8 rounded-lg border-rose-200 bg-rose-50/70 px-2.5 text-xs text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-950/50"
														onClick={() => setDeleting(row)}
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
										aria-label="Ukuran halaman"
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
				</section>

				<ExaminationDialog
					open={editing !== undefined}
					item={editing}
					academicYears={academicYears}
					classes={allClasses}
					classSubjects={allClassSubjectOptions}
					isSaving={createMutation.isPending || updateMutation.isPending}
					fieldError={fieldError}
					onFieldChange={() => setFieldError(null)}
					onClose={() => setEditing(undefined)}
					onSave={handleSave}
				/>

				<DeleteExaminationDialog
					item={deleting}
					isDeleting={deleteMutation.isPending}
					onClose={() => setDeleting(null)}
					onConfirm={handleDelete}
				/>
			</div>
		</main>
	);
}
