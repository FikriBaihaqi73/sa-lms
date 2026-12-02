import type React from "react";
import { useEffect, useMemo, useState } from "react";
import {
	useAcademicYears,
	useAllExaminationScores,
	useClasses,
	useCreateScore,
	useExaminations,
	useGradesLookup,
	useMultiClassStudents,
	useUpdateScore,
} from "../hooks/useExaminationScores";
import type {
	ExaminationOption,
	ExaminationParticipantRow,
	ExaminationScoreItem,
} from "../types";
import { resolveGradeFromScore } from "../utils/grade-resolver";
import { ExaminationScoreAuditDialog } from "./examination-score-audit-dialog";
import { ExaminationScoreDialog } from "./examination-score-dialog";
import {
	ExaminationScoresFilter,
	type ScoreStatusFilterType,
} from "./examination-scores-filter";
import { ExaminationScoresHeader } from "./examination-scores-header";
import { ExaminationScoresStats } from "./examination-scores-stats";
import { ExaminationScoresTable } from "./examination-scores-table";

export const ExaminationScoresPage: React.FC = () => {
	// 1. Academic Year & Filters State
	const { data: academicYears = [] } = useAcademicYears();
	const [selectedAcademicYearId, setSelectedAcademicYearId] =
		useState<string>("");
	const [hasInitializedYear, setHasInitializedYear] = useState(false);

	// Set default ke tahun ajaran aktif saat pertama kali halaman dibuka
	useEffect(() => {
		if (!hasInitializedYear && academicYears.length > 0) {
			const activeYear =
				academicYears.find((y) => y.is_active) ?? academicYears[0];
			if (activeYear) {
				setSelectedAcademicYearId(activeYear.id);
			}
			setHasInitializedYear(true);
		}
	}, [academicYears, hasInitializedYear]);

	const { data: rawClasses = [] } = useClasses(
		selectedAcademicYearId || undefined,
	);

	// Filter kelas sesuai tahun ajaran terpilih
	const classes = useMemo(() => {
		if (!selectedAcademicYearId) return rawClasses;
		const hasAyTag = rawClasses.some((c) => Boolean(c.academic_year_id));
		if (!hasAyTag) return rawClasses;
		return rawClasses.filter(
			(c) => c.academic_year_id === selectedAcademicYearId,
		);
	}, [rawClasses, selectedAcademicYearId]);

	const [selectedClassId, setSelectedClassId] = useState<string>("");
	const [selectedExamId, setSelectedExamId] = useState<string>("");
	const [search, setSearch] = useState<string>("");
	const [statusFilter, setStatusFilter] =
		useState<ScoreStatusFilterType>("all");
	const [page, setPage] = useState<number>(1);
	const [limit, setLimit] = useState<number>(10);

	// Reset classId jika kelas tidak lagi ada pada tahun ajaran yang baru dipilih
	useEffect(() => {
		if (selectedClassId && !classes.some((c) => c.id === selectedClassId)) {
			setSelectedClassId("");
		}
	}, [classes, selectedClassId]);

	// 2. Queries Utama (Examinations, Scores, Grades)
	const { data: allExaminations = [], isLoading: isLoadingExams } =
		useExaminations();
	const { data: allScores = [], isLoading: isLoadingScores } =
		useAllExaminationScores();
	const { data: gradesMaster = [] } = useGradesLookup();

	// Filter ujian sesuai tahun ajaran & kelas
	const availableExaminations = useMemo(() => {
		return allExaminations.filter((exam) => {
			const matchesYear =
				!selectedAcademicYearId ||
				exam.classSubject?.academic_year?.id === selectedAcademicYearId;
			const matchesClass =
				!selectedClassId || exam.classSubject?.class?.id === selectedClassId;
			return matchesYear && matchesClass;
		});
	}, [allExaminations, selectedAcademicYearId, selectedClassId]);

	// Reset selectedExamId jika ujian tidak lagi tersedia pada filter kelas/tahun
	useEffect(() => {
		if (
			selectedExamId &&
			!availableExaminations.some((e) => e.id === selectedExamId)
		) {
			setSelectedExamId("");
		}
	}, [availableExaminations, selectedExamId]);

	// Ujian yang ditampilkan di tabel utama
	const displayedExaminations = useMemo(() => {
		if (!selectedExamId) return availableExaminations;
		return availableExaminations.filter((e) => e.id === selectedExamId);
	}, [availableExaminations, selectedExamId]);

	// Ambil daftar classId unik dari ujian yang ditampilkan
	const relevantClassIds = useMemo(() => {
		const ids = new Set<string>();
		if (selectedClassId) {
			ids.add(selectedClassId);
		}
		for (const exam of displayedExaminations) {
			const cid = exam.classSubject?.class?.id;
			if (cid) ids.add(cid);
		}
		return Array.from(ids);
	}, [displayedExaminations, selectedClassId]);

	// Ambil data siswa untuk seluruh kelas yang memiliki ujian
	const { studentsByClassId, isLoading: isLoadingStudents } =
		useMultiClassStudents(relevantClassIds);

	// Mutations
	const createScoreMutation = useCreateScore();
	const updateScoreMutation = useUpdateScore();

	// Dialogs State
	const [isInputDialogOpened, setIsInputDialogOpened] =
		useState<boolean>(false);
	const [targetRowForDialog, setTargetRowForDialog] =
		useState<ExaminationParticipantRow | null>(null);

	const [isAuditDialogOpened, setIsAuditDialogOpened] =
		useState<boolean>(false);
	const [auditTargetItem, setAuditTargetItem] =
		useState<ExaminationScoreItem | null>(null);
	const [auditTargetRow, setAuditTargetRow] =
		useState<ExaminationParticipantRow | null>(null);

	// 3. Gabungkan daftar siswa peserta ujian & data nilai ujian dalam satu daftar terpadu
	const mergedParticipants: ExaminationParticipantRow[] = useMemo(() => {
		const scoresByKey = new Map<string, ExaminationScoreItem>();
		for (const score of allScores) {
			scoresByKey.set(`${score.examinationId}::${score.studentId}`, score);
		}

		const rows: ExaminationParticipantRow[] = [];
		const addedKeys = new Set<string>();

		for (const exam of displayedExaminations) {
			const classId = exam.classSubject?.class?.id ?? null;
			const className = exam.classSubject?.class?.name ?? "Kelas";
			const subjectName = exam.classSubject?.subject?.name ?? null;
			const academicYearId = exam.classSubject?.academic_year?.id ?? null;
			const academicYearName =
				exam.classSubject?.academic_year?.academic_year ?? null;
			const enrolledStudents = classId
				? (studentsByClassId[classId] ?? [])
				: [];

			for (const stu of enrolledStudents) {
				const rowKey = `${exam.id}::${stu.studentId}`;
				addedKeys.add(rowKey);
				rows.push({
					rowKey,
					examinationId: exam.id,
					examinationTitle: exam.title,
					examinationDate: exam.examinationDate ?? null,
					maximumScore: exam.maximumScore ?? null,
					assignmentTypeName: exam.assignmentType?.name ?? null,
					subjectName,
					classId,
					className: stu.className ?? className,
					academicYearId,
					academicYearName,
					studentId: stu.studentId,
					studentNumber: stu.studentNumber,
					fullName: stu.fullName,
					scoreRecord: scoresByKey.get(rowKey) ?? null,
				});
			}

			// Sertakan juga siswa yang sudah memiliki nilai di ujian ini meskipun belum termuat di classStudents
			for (const score of allScores) {
				if (score.examinationId !== exam.id) continue;
				const rowKey = `${exam.id}::${score.studentId}`;
				if (addedKeys.has(rowKey)) continue;
				addedKeys.add(rowKey);
				rows.push({
					rowKey,
					examinationId: exam.id,
					examinationTitle: exam.title,
					examinationDate: exam.examinationDate ?? null,
					maximumScore: exam.maximumScore ?? null,
					assignmentTypeName: exam.assignmentType?.name ?? null,
					subjectName,
					classId,
					className,
					academicYearId,
					academicYearName,
					studentId: score.studentId,
					studentNumber: score.student?.studentNumber ?? "-",
					fullName: score.student?.profile?.fullName ?? "Siswa",
					scoreRecord: score,
				});
			}
		}

		// Sertakan score eksisting lain yang cocok dengan filter jika ujiannya tidak berada di list top-N
		for (const score of allScores) {
			const rowKey = `${score.examinationId}::${score.studentId}`;
			if (addedKeys.has(rowKey)) continue;
			const scoreExam = score.examination;
			if (!scoreExam) continue;
			const ayId = scoreExam.classSubject?.academic_year?.id ?? "";
			const clsId = scoreExam.classSubject?.class?.id ?? "";
			if (selectedAcademicYearId && ayId !== selectedAcademicYearId) continue;
			if (selectedClassId && clsId !== selectedClassId) continue;
			if (selectedExamId && score.examinationId !== selectedExamId) continue;

			addedKeys.add(rowKey);
			rows.push({
				rowKey,
				examinationId: score.examinationId,
				examinationTitle: scoreExam.title,
				examinationDate: scoreExam.examinationDate ?? null,
				maximumScore: scoreExam.maximumScore ?? null,
				assignmentTypeName: scoreExam.assignmentType?.name ?? null,
				subjectName: scoreExam.classSubject?.subject?.name ?? null,
				classId: clsId || null,
				className: scoreExam.classSubject?.class?.name ?? "Kelas",
				academicYearId: ayId || null,
				academicYearName:
					scoreExam.classSubject?.academic_year?.academic_year ?? null,
				studentId: score.studentId,
				studentNumber: score.student?.studentNumber ?? "-",
				fullName: score.student?.profile?.fullName ?? "Siswa",
				scoreRecord: score,
			});
		}

		return rows;
	}, [
		allScores,
		displayedExaminations,
		studentsByClassId,
		selectedAcademicYearId,
		selectedClassId,
		selectedExamId,
	]);

	// 4. Filter pencarian teks & status nilai
	const filteredParticipants = useMemo(() => {
		const q = search.trim().toLowerCase();
		return mergedParticipants.filter((row) => {
			if (q !== "") {
				const matchesName = row.fullName.toLowerCase().includes(q);
				const matchesNis = row.studentNumber.toLowerCase().includes(q);
				const matchesExam = row.examinationTitle.toLowerCase().includes(q);
				const matchesSubject = (row.subjectName ?? "")
					.toLowerCase()
					.includes(q);
				const matchesClass = (row.className ?? "").toLowerCase().includes(q);
				if (
					!matchesName &&
					!matchesNis &&
					!matchesExam &&
					!matchesSubject &&
					!matchesClass
				) {
					return false;
				}
			}

			const hasScore =
				row.scoreRecord !== null &&
				row.scoreRecord !== undefined &&
				row.scoreRecord.score !== null;

			if (statusFilter === "graded" && !hasScore) return false;
			if (statusFilter === "ungraded" && hasScore) return false;

			return true;
		});
	}, [mergedParticipants, search, statusFilter]);

	const paginatedParticipants = useMemo(() => {
		const start = (page - 1) * limit;
		return filteredParticipants.slice(start, start + limit);
	}, [filteredParticipants, page, limit]);

	// 5. Statistik ringkas pada cakupan aktif
	const stats = useMemo(() => {
		const totalStudents = mergedParticipants.length;
		let gradedCount = 0;
		let sumScore = 0;
		let max: number | null = null;
		let min: number | null = null;

		for (const row of mergedParticipants) {
			if (row.scoreRecord && row.scoreRecord.score !== null) {
				gradedCount += 1;
				const val = Number(row.scoreRecord.score);
				sumScore += val;
				if (max === null || val > max) max = val;
				if (min === null || val < min) min = val;
			}
		}

		const averageScore = gradedCount > 0 ? sumScore / gradedCount : null;
		const averageGrade = resolveGradeFromScore(averageScore, gradesMaster);
		const unassignedCount = totalStudents - gradedCount;

		return {
			totalStudents,
			gradedCount,
			unassignedCount,
			averageScore,
			averageGrade,
			maxScore: max,
			minScore: min,
		};
	}, [mergedParticipants, gradesMaster]);

	// Handlers Dialog
	const handleOpenGeneralInput = () => {
		setTargetRowForDialog(null);
		setIsInputDialogOpened(true);
	};

	const handleOpenInputForRow = (row: ExaminationParticipantRow) => {
		setTargetRowForDialog(row);
		setIsInputDialogOpened(true);
	};

	const handleOpenAuditForRow = (
		scoreItem: ExaminationScoreItem,
		row: ExaminationParticipantRow,
	) => {
		setAuditTargetItem(scoreItem);
		setAuditTargetRow(row);
		setIsAuditDialogOpened(true);
	};

	const handleSaveScore = async (payload: {
		studentId: string;
		examinationId: string;
		score: number;
		notes?: string;
	}) => {
		const existing = allScores.find(
			(s) =>
				s.studentId === payload.studentId &&
				s.examinationId === payload.examinationId,
		);

		if (existing?.id) {
			await updateScoreMutation.mutateAsync({
				id: existing.id,
				input: {
					score: payload.score,
					notes: payload.notes,
					examinationId: payload.examinationId,
					studentId: payload.studentId,
				},
			});
		} else {
			await createScoreMutation.mutateAsync({
				examinationId: payload.examinationId,
				studentId: payload.studentId,
				score: payload.score,
				notes: payload.notes,
			});
		}
	};

	const handleResetFilters = () => {
		const activeYear =
			academicYears.find((y) => y.is_active) ?? academicYears[0];
		setSelectedAcademicYearId(activeYear?.id ?? "");
		setSelectedClassId("");
		setSelectedExamId("");
		setSearch("");
		setStatusFilter("all");
		setPage(1);
	};

	const auditExamination: ExaminationOption | null = useMemo(() => {
		if (!auditTargetRow) return null;
		return (
			allExaminations.find((e) => e.id === auditTargetRow.examinationId) ?? {
				id: auditTargetRow.examinationId,
				title: auditTargetRow.examinationTitle,
				maximumScore: auditTargetRow.maximumScore ?? null,
			}
		);
	}, [auditTargetRow, allExaminations]);

	return (
		<main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100 sm:p-6">
			<div className="mx-auto max-w-7xl space-y-4">
				{/* 1. Header */}
				<ExaminationScoresHeader onOpenInputDialog={handleOpenGeneralInput} />

				{/* 2. 4 Kartu Statistik */}
				<ExaminationScoresStats
					gradedCount={stats.gradedCount}
					totalStudents={stats.totalStudents}
					averageScore={stats.averageScore}
					averageGrade={stats.averageGrade}
					maxScore={stats.maxScore}
					minScore={stats.minScore}
					unassignedCount={stats.unassignedCount}
				/>

				{/* 3. Filter Bar Terpadu */}
				<ExaminationScoresFilter
					academicYearId={selectedAcademicYearId}
					onAcademicYearChange={(val) => {
						setSelectedAcademicYearId(val);
						setPage(1);
					}}
					academicYears={academicYears}
					classId={selectedClassId}
					onClassChange={(val) => {
						setSelectedClassId(val);
						setPage(1);
					}}
					classes={classes}
					examinationId={selectedExamId}
					onExaminationChange={(val) => {
						setSelectedExamId(val);
						setPage(1);
					}}
					examinations={availableExaminations}
					search={search}
					onSearchChange={(val) => {
						setSearch(val);
						setPage(1);
					}}
					statusFilter={statusFilter}
					onStatusFilterChange={(val) => {
						setStatusFilter(val);
						setPage(1);
					}}
					onReset={handleResetFilters}
				/>

				{/* 4. Tabel Utama Daftar Siswa & Nilai Ujian */}
				<ExaminationScoresTable
					rows={paginatedParticipants}
					totalCount={filteredParticipants.length}
					page={page}
					limit={limit}
					onPageChange={setPage}
					onLimitChange={(nextLimit) => {
						setLimit(nextLimit);
						setPage(1);
					}}
					grades={gradesMaster}
					onOpenInputForRow={handleOpenInputForRow}
					onOpenAuditForRow={handleOpenAuditForRow}
					isLoading={isLoadingExams || isLoadingStudents || isLoadingScores}
				/>

				{/* 5. Modal Input / Koreksi Nilai */}
				<ExaminationScoreDialog
					open={isInputDialogOpened}
					onClose={() => setIsInputDialogOpened(false)}
					examinations={availableExaminations}
					defaultExaminationId={selectedExamId}
					preselectedRow={targetRowForDialog}
					studentsByClassId={studentsByClassId}
					existingScores={allScores}
					grades={gradesMaster}
					onSave={handleSaveScore}
					isSaving={
						createScoreMutation.isPending || updateScoreMutation.isPending
					}
				/>

				{/* 6. Modal Audit Metadata */}
				<ExaminationScoreAuditDialog
					open={isAuditDialogOpened}
					onClose={() => setIsAuditDialogOpened(false)}
					scoreItem={auditTargetItem}
					student={auditTargetRow}
					examination={auditExamination}
					grades={gradesMaster}
				/>
			</div>
		</main>
	);
};
