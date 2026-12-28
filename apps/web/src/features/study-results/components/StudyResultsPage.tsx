import React, { useState } from "react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/useDebounce";
import { ApiError, type ApiFieldError } from "@/lib/api";
import {
	useAcademicStatusesOptions,
	useAcademicYearsOptions,
	useClassesOptions,
	useCreateStudyResult,
	useDeleteStudyResult,
	useDepartmentsOptions,
	useSemestersOptions,
	useStudentsOptions,
	useStudyResultStats,
	useStudyResults,
	useUpdateStudyResult,
} from "../hooks/useStudyResults";
import type { StudyResultFormValues } from "../schemas/studyResultSchema";
import type { StudyResult } from "../types";
import { DeleteStudyResultDialog } from "./DeleteStudyResultDialog";
import { StudyResultDetailDialog } from "./StudyResultDetailDialog";
import { StudyResultDialog } from "./StudyResultDialog";
import { StudyResultsFilter } from "./StudyResultsFilter";
import { StudyResultsHeader } from "./StudyResultsHeader";
import { StudyResultsStats } from "./StudyResultsStats";
import { StudyResultsTable } from "./StudyResultsTable";

export const StudyResultsPage: React.FC = () => {
	// Filters and pagination state
	const [search, setSearch] = useState("");
	const debouncedSearch = useDebounce(search, 300);
	const [departmentId, setDepartmentId] = useState("");
	const [classId, setClassId] = useState("");
	const [academicYearId, setAcademicYearId] = useState("");
	const [semesterId, setSemesterId] = useState("");
	const [academicStatusId, setAcademicStatusId] = useState("");
	const [page, setPage] = useState(1);
	const limit = 10;

	// Dialogs state
	const [isFormOpen, setIsFormOpen] = useState(false);
	const [editingResult, setEditingResult] = useState<StudyResult | null>(null);
	const [viewingResult, setViewingResult] = useState<StudyResult | null>(null);
	const [deletingResult, setDeletingResult] = useState<StudyResult | null>(
		null,
	);
	const [serverError, setServerError] = useState<string | undefined>();
	const [serverFieldErrors, setServerFieldErrors] = useState<ApiFieldError[]>(
		[],
	);

	// Queries
	const studyResultsQuery = useStudyResults({
		page,
		limit,
		search: debouncedSearch.trim() || undefined,
		departmentId: departmentId || undefined,
		classId: classId || undefined,
		academicYearId: academicYearId || undefined,
		semesterId: semesterId || undefined,
		academicStatusId: academicStatusId || undefined,
	});

	const departmentsQuery = useDepartmentsOptions();
	const classesQuery = useClassesOptions();
	const academicYearsQuery = useAcademicYearsOptions();
	const semestersQuery = useSemestersOptions();
	const academicStatusesQuery = useAcademicStatusesOptions();
	const studentsQuery = useStudentsOptions();

	// Mutations
	const createMutation = useCreateStudyResult();
	const updateMutation = useUpdateStudyResult();
	const deleteMutation = useDeleteStudyResult();

	const resultsList = studyResultsQuery.data?.data || [];
	const meta = studyResultsQuery.data?.meta;
	const totalPages = Math.max(meta?.totalPages || 1, 1);
	const totalData = meta?.totalData ?? resultsList.length;

	const stats = useStudyResultStats(resultsList, totalData);

	// Handlers
	const handleOpenAdd = () => {
		setEditingResult(null);
		setServerError(undefined);
		setServerFieldErrors([]);
		setIsFormOpen(true);
	};

	const handleOpenEdit = (res: StudyResult) => {
		setEditingResult(res);
		setServerError(undefined);
		setServerFieldErrors([]);
		setIsFormOpen(true);
	};

	const handleOpenDetail = (res: StudyResult) => {
		setViewingResult(res);
	};

	const handleOpenDelete = (res: StudyResult) => {
		setDeletingResult(res);
	};

	const handleSaveResult = async (values: StudyResultFormValues) => {
		setServerError(undefined);
		setServerFieldErrors([]);
		try {
			if (editingResult) {
				await updateMutation.mutateAsync({
					id: editingResult.id,
					data: {
						studentId: values.studentId,
						academicYearId: values.academicYearId,
						semesterId: values.semesterId,
						academicStatusId: values.academicStatusId ?? null,
						totalCredits: values.totalCredits ?? null,
						semesterGpa: values.semesterGpa ?? null,
						cumulativeGpa: values.cumulativeGpa ?? null,
					},
				});
				toast.success("Data hasil belajar siswa berhasil diperbarui.");
			} else {
				await createMutation.mutateAsync({
					studentId: values.studentId,
					academicYearId: values.academicYearId,
					semesterId: values.semesterId,
					academicStatusId: values.academicStatusId ?? null,
					totalCredits: values.totalCredits ?? null,
					semesterGpa: values.semesterGpa ?? null,
					cumulativeGpa: values.cumulativeGpa ?? null,
				});
				toast.success("Data hasil belajar siswa berhasil ditambahkan.");
			}

			setIsFormOpen(false);
			setEditingResult(null);
			setServerError(undefined);
			setServerFieldErrors([]);
			await studyResultsQuery.refetch();
		} catch (err) {
			if (err instanceof ApiError) {
				setServerFieldErrors(err.fieldErrors);
				if (err.status === 409) {
					setServerError(err.message);
					return;
				}
				if (err.fieldErrors.length > 0) return;
			}
			const msg =
				err instanceof Error
					? err.message
					: "Gagal menyimpan data hasil belajar siswa.";
			toast.error(msg);
		}
	};

	const handleConfirmDelete = async () => {
		if (!deletingResult) return;
		try {
			await deleteMutation.mutateAsync(deletingResult.id);
			toast.success("Data hasil belajar siswa berhasil dihapus.");
			setDeletingResult(null);
			await studyResultsQuery.refetch();
		} catch (err) {
			const msg =
				err instanceof Error
					? err.message
					: "Gagal menghapus data hasil belajar.";
			toast.error(msg);
		}
	};

	const handleResetFilters = () => {
		setSearch("");
		setDepartmentId("");
		setClassId("");
		setAcademicYearId("");
		setSemesterId("");
		setAcademicStatusId("");
		setPage(1);
	};

	return (
		<main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">
			<div className="mx-auto max-w-7xl space-y-6">
				{/* Page Header */}
				<StudyResultsHeader
					onAddResult={handleOpenAdd}
				/>

				{/* 4 Stats Cards */}
				<StudyResultsStats
					stats={stats}
					isLoading={studyResultsQuery.isPending}
				/>

				{/* Filter Bar */}
				<StudyResultsFilter
					search={search}
					departmentId={departmentId}
					classId={classId}
					academicYearId={academicYearId}
					semesterId={semesterId}
					academicStatusId={academicStatusId}
					departments={departmentsQuery.data || []}
					classes={classesQuery.data || []}
					academicYears={academicYearsQuery.data || []}
					semesters={semestersQuery.data || []}
					academicStatuses={academicStatusesQuery.data || []}
					onSearchChange={(v) => {
						setSearch(v);
						setPage(1);
					}}
					onDepartmentChange={(v) => {
						setDepartmentId(v);
						setPage(1);
					}}
					onClassChange={(v) => {
						setClassId(v);
						setPage(1);
					}}
					onAcademicYearChange={(v) => {
						setAcademicYearId(v);
						setPage(1);
					}}
					onSemesterChange={(v) => {
						setSemesterId(v);
						setPage(1);
					}}
					onAcademicStatusChange={(v) => {
						setAcademicStatusId(v);
						setPage(1);
					}}
					onReset={handleResetFilters}
				/>

				{/* Interactive Table / Empty State */}
				<StudyResultsTable
					data={resultsList}
					departments={departmentsQuery.data || []}
					page={page}
					totalPages={totalPages}
					totalData={totalData}
					isLoading={studyResultsQuery.isPending}
					onPageChange={setPage}
					onViewDetail={handleOpenDetail}
					onEdit={handleOpenEdit}
					onDelete={handleOpenDelete}
					onAddNew={handleOpenAdd}
				/>
			</div>

			{/* Create / Edit Dialog */}
			<StudyResultDialog
				open={isFormOpen}
				result={editingResult}
				students={studentsQuery.data || []}
				academicYears={academicYearsQuery.data || []}
				semesters={semestersQuery.data || []}
				academicStatuses={academicStatusesQuery.data || []}
				isStudentsLoading={studentsQuery.isPending}
				studentsError={
					studentsQuery.error instanceof Error
						? studentsQuery.error.message
						: undefined
				}
				onRetryStudents={() => void studentsQuery.refetch()}
				serverError={serverError}
				serverFieldErrors={serverFieldErrors}
				isSaving={createMutation.isPending || updateMutation.isPending}
				onClose={() => {
					setIsFormOpen(false);
					setEditingResult(null);
				}}
				onSave={handleSaveResult}
			/>

			{/* Detail Dialog */}
			<StudyResultDetailDialog
				open={Boolean(viewingResult)}
				result={viewingResult}
				departments={departmentsQuery.data || []}
				onClose={() => setViewingResult(null)}
				onEdit={handleOpenEdit}
			/>

			{/* Delete Confirmation Dialog */}
			<DeleteStudyResultDialog
				open={Boolean(deletingResult)}
				result={deletingResult}
				isDeleting={deleteMutation.isPending}
				onClose={() => setDeletingResult(null)}
				onConfirm={handleConfirmDelete}
			/>
		</main>
	);
};
