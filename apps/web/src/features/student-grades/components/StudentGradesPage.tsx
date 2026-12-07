import {
	ChevronDown,
	Edit2,
	GraduationCap,
	Layers,
	Plus,
	RotateCcw,
	Search,
	Sparkles,
	Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAcademicYears } from "@/features/academic-years/hooks/useAcademicYears";
import { useGrades } from "@/features/grades/hooks/useGrades";
import { useDebounce } from "@/hooks/useDebounce";
import { ApiError } from "@/lib/api";
import {
	useAutoCalculateStudentGrades,
	useCreateStudentGrade,
	useDeleteStudentGrade,
	useMultiClassGradeStudents,
	useStudentGradeClassSubjects,
	useStudentGradeStats,
	useStudentGradeStudents,
	useStudentGrades,
	useUpdateStudentGrade,
} from "../hooks/useStudentGrades";
import type { StudentGradeFormValues } from "../schemas/studentGradeSchema";
import type {
	AutoCalculateStudentGradeInput,
	AutoCalculateStudentGradeResult,
	StudentGrade,
} from "../types";
import { formatScore } from "../utils/formatScore";
import { AutoGradeDialog } from "./AutoGradeDialog";
import { StudentGradeDialog } from "./StudentGradeDialog";
import { StudentGradeStats } from "./StudentGradeStats";

function errorMessage(error: unknown) {
	return error instanceof ApiError
		? error.message
		: error instanceof Error
			? error.message
			: "Terjadi kesalahan. Silakan coba lagi.";
}

function CustomSelect({
	value,
	options,
	onChange,
	className = "",
}: {
	value: string;
	options: { value: string; label: string }[];
	onChange: (value: string) => void;
	className?: string;
}) {
	const [open, setOpen] = useState(false);
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const handleOutsideClick = (event: MouseEvent) => {
			if (ref.current && !ref.current.contains(event.target as Node)) {
				setOpen(false);
			}
		};
		document.addEventListener("mousedown", handleOutsideClick);
		return () => document.removeEventListener("mousedown", handleOutsideClick);
	}, []);

	const selectedLabel =
		options.find((option) => option.value === value)?.label ??
		options[0]?.label ??
		"";

	return (
		<div ref={ref} className={`relative ${className}`}>
			<button
				type="button"
				onClick={() => setOpen((current) => !current)}
				className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-zinc-200 bg-white px-3 py-1 text-left text-xs shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-slate-100 dark:focus-visible:ring-zinc-300"
			>
				<span className="truncate">{selectedLabel}</span>
				<ChevronDown className="size-3.5 shrink-0 opacity-60" />
			</button>
			{open && (
				<div className="absolute left-0 z-50 mt-1 max-h-60 w-full min-w-[140px] overflow-auto rounded-md border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
					{options.map((option) => (
						<button
							key={option.value}
							type="button"
							onClick={() => {
								onChange(option.value);
								setOpen(false);
							}}
							className={`block w-full px-3 py-1.5 text-left text-xs transition-colors ${
								option.value === value
									? "bg-blue-600 text-white"
									: "text-slate-900 hover:bg-blue-600 hover:text-white dark:text-slate-100 dark:hover:bg-blue-600 dark:hover:text-white"
							}`}
						>
							{option.label}
						</button>
					))}
				</div>
			)}
		</div>
	);
}

export function StudentGradesPage() {
	const [search, setSearch] = useState("");
	const [classSubjectId, setClassSubjectId] = useState("");
	const [academicYearId, setAcademicYearId] = useState("");
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState(10);
	const [editing, setEditing] = useState<StudentGrade | null | undefined>(
		undefined,
	);
	const [deleting, setDeleting] = useState<StudentGrade | null>(null);
	const [dialogClassSubjectId, setDialogClassSubjectId] = useState("");
	const [isAutoGradeOpen, setIsAutoGradeOpen] = useState(false);
	const [autoGradeClassSubjectIds, setAutoGradeClassSubjectIds] = useState<
		string[]
	>([]);
	const [autoGradePreview, setAutoGradePreview] =
		useState<AutoCalculateStudentGradeResult | null>(null);
	const [autoGradeError, setAutoGradeError] = useState<string | null>(null);
	const [fieldErrors, setFieldErrors] = useState<
		{ field: string; message: string }[]
	>([]);

	const debouncedSearch = useDebounce(search, 400);
	const listQuery = useStudentGrades({
		page,
		limit,
		search: debouncedSearch,
		classSubjectId: classSubjectId || undefined,
		academicYearId: academicYearId || undefined,
	});
	const statsQuery = useStudentGradeStats();
	const classSubjectsQuery = useStudentGradeClassSubjects();
	const yearsQuery = useAcademicYears();
	const gradesQuery = useGrades();
	const createMutation = useCreateStudentGrade();
	const updateMutation = useUpdateStudentGrade();
	const deleteMutation = useDeleteStudentGrade();
	const autoCalculateMutation = useAutoCalculateStudentGrades();
	const classSubjects = useMemo(
		() => classSubjectsQuery.data ?? [],
		[classSubjectsQuery.data],
	);
	const selectedDialogClassSubject = classSubjects.find(
		(option) => option.id === dialogClassSubjectId,
	);
	const selectedAutoGradeClassIds = useMemo(
		() =>
			autoGradeClassSubjectIds
				.map((id) => classSubjects.find((option) => option.id === id)?.classId)
				.filter((id): id is string => Boolean(id)),
		[autoGradeClassSubjectIds, classSubjects],
	);
	const studentsQuery = useStudentGradeStudents(
		selectedDialogClassSubject?.classId,
		editing === null,
	);
	const autoGradeStudentsQuery = useMultiClassGradeStudents(
		selectedAutoGradeClassIds,
		isAutoGradeOpen,
	);
	const students = studentsQuery.data ?? [];
	const years = useMemo(
		() =>
			(yearsQuery.data ?? []).map((year) => ({
				id: year.id,
				label: year.academic_year,
			})),
		[yearsQuery.data],
	);
	const rows = listQuery.data?.data ?? [];
	const meta = listQuery.data?.meta ?? {
		totalData: 0,
		totalPages: 0,
		currentPage: page,
		perPage: limit,
	};
	const hasFilter = Boolean(search || classSubjectId || academicYearId);
	const selectedStudent = editing
		? {
				id: editing.studentId,
				label: `${editing.student.profile?.fullName ?? "-"} (${editing.student.studentNumber})`,
			}
		: undefined;

	const save = async (values: StudentGradeFormValues) => {
		setFieldErrors([]);
		try {
			const selectedAcademicYearId =
				classSubjects.find((option) => option.id === values.classSubjectId)
					?.academicYearId ?? values.academicYearId;
			if (editing) {
				await updateMutation.mutateAsync({
					id: editing.id,
					input: {
						assignmentScore: values.assignmentScore,
						quizScore: values.quizScore,
						midExamScore: values.midExamScore,
						finalExamScore: values.finalExamScore,
						finalScore: values.finalScore,
						gradeId: values.gradeId,
						remarks: values.remarks,
					},
				});
				toast.success("Nilai siswa berhasil diperbarui.");
			} else {
				await createMutation.mutateAsync({
					...values,
					academicYearId: selectedAcademicYearId,
				});
				toast.success("Nilai siswa berhasil ditambahkan.");
			}
			setEditing(undefined);
		} catch (error) {
			if (error instanceof ApiError && error.status === 400) {
				setFieldErrors(
					error.fieldErrors.length > 0
						? error.fieldErrors
						: [{ field: "studentId", message: error.message }],
				);
			} else {
				toast.error(errorMessage(error));
			}
		}
	};

	const remove = async () => {
		if (!deleting) return;
		try {
			await deleteMutation.mutateAsync(deleting.id);
			setDeleting(null);
			toast.success("Nilai siswa berhasil dihapus.");
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const resetFilters = () => {
		setSearch("");
		setClassSubjectId("");
		setAcademicYearId("");
		setPage(1);
	};
	const openCreateDialog = () => {
		setFieldErrors([]);
		setDialogClassSubjectId("");
		setEditing(null);
	};
	const openEditDialog = (grade: StudentGrade) => {
		setFieldErrors([]);
		setDialogClassSubjectId(grade.classSubjectId);
		setEditing(grade);
	};

	const openAutoGradeDialog = () => {
		setAutoGradeClassSubjectIds([]);
		setAutoGradePreview(null);
		setAutoGradeError(null);
		setIsAutoGradeOpen(true);
	};

	const handlePreviewAutoGrade = async (
		input: AutoCalculateStudentGradeInput,
	) => {
		setAutoGradeError(null);
		try {
			const result = await autoCalculateMutation.mutateAsync({
				...input,
				dryRun: true,
			});
			setAutoGradePreview(result);
		} catch (error) {
			setAutoGradeError(errorMessage(error));
		}
	};

	const handleApplyAutoGrade = async (
		input: AutoCalculateStudentGradeInput,
	) => {
		setAutoGradeError(null);
		try {
			const result = await autoCalculateMutation.mutateAsync({
				...input,
				dryRun: false,
			});
			toast.success(
				`Penilaian otomatis selesai: ${result.processedCount} siswa diproses (${result.createdCount} dibuat, ${result.updatedCount} diperbarui).`,
			);
			setIsAutoGradeOpen(false);
		} catch (error) {
			setAutoGradeError(errorMessage(error));
		}
	};

	const handleDialogAutoCalculate = async (params: {
		classSubjectId: string;
		academicYearId?: string;
		studentId: string;
	}) => {
		try {
			const result = await autoCalculateMutation.mutateAsync({
				classSubjectId: params.classSubjectId,
				academicYearId: params.academicYearId,
				studentId: params.studentId,
				dryRun: true,
			});
			const item = result.items[0] ?? null;
			if (!item) {
				toast.info("Data siswa tidak ditemukan pada kelas mata pelajaran ini.");
				return null;
			}
			toast.success(
				`Nilai otomatis dihitung (Tugas ${item.completedAssignments}/${item.totalAssignments}, Ujian ${item.completedExaminations}/${item.totalExaminations}).`,
			);
			return item;
		} catch (error) {
			toast.error(errorMessage(error));
			return null;
		}
	};

	return (
		<main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100 sm:p-6">
			<div className="mx-auto max-w-[1600px] space-y-4">
				<header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex items-center gap-3">
						<div className="flex size-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
							<GraduationCap className="size-6" />
						</div>
						<div>
							<h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
								Nilai Siswa
							</h1>
							<p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
								Kelola nilai akademik siswa pada setiap mata pelajaran kelas dan
								tahun ajaran.
							</p>
						</div>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<Button
							type="button"
							variant="outline"
							className="h-9 gap-2 rounded-xl px-4 text-xs font-semibold"
							onClick={openAutoGradeDialog}
						>
							<Sparkles className="size-4 text-blue-600 dark:text-blue-400" />
							<span>Hitung Nilai Otomatis</span>
						</Button>
						<Button
							className="h-9 gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
							onClick={openCreateDialog}
						>
							<Plus className="size-4" />
							<span>Tambah Nilai</span>
						</Button>
					</div>
				</header>

				<StudentGradeStats
					stats={statsQuery.data}
					isLoading={statsQuery.isPending}
					isError={statsQuery.isError}
				/>

				<section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
					<label className="md:col-span-2">
						<span className="mb-1 block text-[10px] font-bold tracking-wider text-slate-500">
							PENCARIAN
						</span>
						<span className="relative block">
							<Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
							<input
								value={search}
								onChange={(event) => {
									setSearch(event.target.value);
									setPage(1);
								}}
								placeholder="Cari siswa, kelas, atau mata pelajaran"
								className="h-9 w-full rounded-lg border-slate-200 bg-white pl-9 text-xs dark:border-slate-800 dark:bg-slate-950"
							/>
						</span>
					</label>
					<div>
						<span className="mb-1 block text-[10px] font-bold tracking-wider text-slate-500">
							1. MATA PELAJARAN KELAS
						</span>
						<CustomSelect
							value={classSubjectId}
							onChange={(value) => {
								setClassSubjectId(value);
								setPage(1);
							}}
							options={[
								{ value: "", label: "Semua" },
								...classSubjects.map((option) => ({
									value: option.id,
									label: option.label,
								})),
							]}
						/>
					</div>
					<div>
						<span className="mb-1 block text-[10px] font-bold tracking-wider text-slate-500">
							2. TAHUN AJARAN
						</span>
						<CustomSelect
							value={academicYearId}
							onChange={(value) => {
								setAcademicYearId(value);
								setPage(1);
							}}
							options={[
								{ value: "", label: "Semua" },
								...years.map((year) => ({ value: year.id, label: year.label })),
							]}
						/>
					</div>
					<button
						type="button"
						onClick={resetFilters}
						aria-label="Reset Filter"
						className="flex size-9 items-center justify-center rounded-lg border-slate-200 text-slate-500 dark:border-slate-800"
					>
						<RotateCcw className="size-4" />
					</button>
				</section>

				<section className="overflow-x-auto rounded-2xl border bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
					{listQuery.isError ? (
						<div className="p-12 text-center text-rose-600">
							{errorMessage(listQuery.error)}
							<br />
							<Button
								variant="outline"
								className="mt-3"
								onClick={() => void listQuery.refetch()}
							>
								Coba lagi
							</Button>
						</div>
					) : listQuery.isPending ? (
						<div className="p-8 text-center">Memuat nilai siswa...</div>
					) : rows.length === 0 ? (
						<div className="p-12 text-center">
							<Layers className="mx-auto size-10 text-slate-400" />
							<p className="mt-2 text-sm font-semibold">
								{hasFilter ? "Nilai tidak ditemukan" : "Belum ada nilai siswa"}
							</p>
							<p className="text-xs text-slate-500">
								{hasFilter
									? "Coba ubah filter yang dipilih."
									: "Klik Tambah Nilai untuk mulai mengisi."}
							</p>
						</div>
					) : (
						<table className="w-full min-w-[1250px] text-left text-sm">
							<thead className="border-b bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-950">
								<tr>
									<th className="p-3">Siswa</th>
									<th className="p-3">Mata Pelajaran / Kelas</th>
									<th className="p-3">Tahun Ajaran</th>
									<th className="p-3">Tugas</th>
									<th className="p-3">Kuis</th>
									<th className="p-3">UTS</th>
									<th className="p-3">UAS</th>
									<th className="p-3">Nilai Akhir</th>
									<th className="p-3">Huruf Mutu</th>
									<th className="p-3">Aksi</th>
								</tr>
							</thead>
							<tbody className="divide-y">
								{rows.map((row) => (
									<tr key={row.id}>
										<td className="p-3">
											<b>{row.student.profile?.fullName ?? "-"}</b>
											<br />
											<span className="text-xs text-slate-500">
												{row.student.studentNumber}
											</span>
										</td>
										<td className="p-3">
											{row.classSubject.subject?.name ?? "-"}
											<br />
											<span className="text-xs text-slate-500">
												{row.classSubject.class?.name ?? "-"}
											</span>
										</td>
										<td className="p-3">{row.academicYear.academic_year}</td>
										{[
											{ key: "assignment", value: row.assignmentScore },
											{ key: "quiz", value: row.quizScore },
											{ key: "mid", value: row.midExamScore },
											{ key: "final", value: row.finalExamScore },
											{ key: "overall", value: row.finalScore },
										].map(({ key, value }) => (
											<td key={key} className="p-3">
												{formatScore(value)}
											</td>
										))}
										<td className="p-3">{row.grade?.grade ?? "-"}</td>
										<td className="p-3">
											<button
												type="button"
												onClick={() => openEditDialog(row)}
												title="Ubah"
												className="mr-2"
											>
												<Edit2 className="size-4" />
											</button>
											<button
												type="button"
												onClick={() => setDeleting(row)}
												title="Hapus"
												className="text-rose-600"
											>
												<Trash2 className="size-4" />
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					)}
				</section>

				{meta.totalPages > 0 && (
					<div className="flex items-center justify-between text-xs">
						<CustomSelect
							value={String(limit)}
							onChange={(value) => {
								setLimit(Number(value));
								setPage(1);
							}}
							className="w-36"
							options={[10, 25, 50, 100].map((count) => ({
								value: String(count),
								label: `${count} / halaman`,
							}))}
						/>
						<div className="flex gap-2">
							<Button
								variant="outline"
								disabled={page <= 1}
								onClick={() => setPage((current) => current - 1)}
							>
								Sebelumnya
							</Button>
							<span className="py-2">
								Halaman {meta.currentPage} dari {meta.totalPages}
							</span>
							<Button
								variant="outline"
								disabled={page >= meta.totalPages}
								onClick={() => setPage((current) => current + 1)}
							>
								Berikutnya
							</Button>
						</div>
					</div>
				)}
			</div>

			<StudentGradeDialog
				open={editing !== undefined}
				item={editing}
				classSubjects={classSubjects}
				academicYears={years}
				students={students}
				selectedStudent={selectedStudent}
				grades={gradesQuery.data ?? []}
				gradesError={
					gradesQuery.isError ? errorMessage(gradesQuery.error) : undefined
				}
				isSaving={createMutation.isPending || updateMutation.isPending}
				fieldErrors={fieldErrors}
				isClassSubjectsLoading={classSubjectsQuery.isPending}
				classSubjectsError={
					classSubjectsQuery.isError
						? errorMessage(classSubjectsQuery.error)
						: undefined
				}
				onRetryClassSubjects={() => void classSubjectsQuery.refetch()}
				isStudentsLoading={studentsQuery.isPending}
				studentsError={
					studentsQuery.isError ? errorMessage(studentsQuery.error) : undefined
				}
				onRetryStudents={() => void studentsQuery.refetch()}
				onClassSubjectChange={(value) => {
					setDialogClassSubjectId(value);
					setFieldErrors([]);
				}}
				onAutoCalculate={handleDialogAutoCalculate}
				isAutoCalculating={autoCalculateMutation.isPending}
				onFieldChange={() => setFieldErrors([])}
				onClose={() => setEditing(undefined)}
				onSave={save}
			/>

			<AutoGradeDialog
				open={isAutoGradeOpen}
				classSubjects={classSubjects}
				students={autoGradeStudentsQuery.data ?? []}
				isStudentsLoading={autoGradeStudentsQuery.isPending}
				isProcessing={autoCalculateMutation.isPending}
				previewResult={autoGradePreview}
				errorMessage={autoGradeError}
				onClassSubjectsChange={(values) => {
					setAutoGradeClassSubjectIds(values);
					setAutoGradePreview(null);
					setAutoGradeError(null);
				}}
				onPreview={handlePreviewAutoGrade}
				onApply={handleApplyAutoGrade}
				onClose={() => setIsAutoGradeOpen(false)}
			/>

			{deleting && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
					<div className="rounded-2xl bg-white p-6 dark:bg-slate-900">
						<h2 className="font-bold">Hapus nilai siswa?</h2>
						<p className="mt-2 text-sm text-slate-500">
							Nilai {deleting.student.profile?.fullName ?? "siswa"} akan dihapus
							secara soft delete.
						</p>
						<div className="mt-5 flex justify-end gap-2">
							<Button variant="outline" onClick={() => setDeleting(null)}>
								Batal
							</Button>
							<Button
								variant="destructive"
								onClick={() => void remove()}
								disabled={deleteMutation.isPending}
							>
								Hapus
							</Button>
						</div>
					</div>
				</div>
			)}
		</main>
	);
}
