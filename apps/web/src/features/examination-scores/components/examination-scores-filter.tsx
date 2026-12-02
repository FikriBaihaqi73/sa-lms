import { Filter, RotateCcw, Search } from "lucide-react";
import type React from "react";
import type {
	AcademicYearOption,
	ClassOption,
	ExaminationOption,
} from "../types";

export type ScoreStatusFilterType = "all" | "graded" | "ungraded";

interface ExaminationScoresFilterProps {
	search: string;
	onSearchChange: (value: string) => void;
	academicYearId: string;
	onAcademicYearChange: (value: string) => void;
	academicYears: AcademicYearOption[];
	classId: string;
	onClassChange: (value: string) => void;
	classes: ClassOption[];
	examinationId: string;
	onExaminationChange: (value: string) => void;
	examinations: ExaminationOption[];
	statusFilter: ScoreStatusFilterType;
	onStatusFilterChange: (status: ScoreStatusFilterType) => void;
	onReset: () => void;
}

export const ExaminationScoresFilter: React.FC<
	ExaminationScoresFilterProps
> = ({
	search,
	onSearchChange,
	academicYearId,
	onAcademicYearChange,
	academicYears,
	classId,
	onClassChange,
	classes,
	examinationId,
	onExaminationChange,
	examinations,
	statusFilter,
	onStatusFilterChange,
	onReset,
}) => {
	return (
		<div className="flex flex-wrap items-end gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800/80 dark:bg-[#111927]">
			{/* 1. Cari Siswa atau Ujian */}
			<div className="min-w-[200px] flex-1">
				<label
					htmlFor="scores_search_input"
					className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
				>
					CARI SISWA / UJIAN
				</label>
				<div className="relative">
					<Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
					<input
						id="scores_search_input"
						type="text"
						value={search}
						onChange={(e) => onSearchChange(e.target.value)}
						placeholder="Cari nama siswa, NIS, atau mata ujian..."
						className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 transition-colors focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-200 dark:placeholder-slate-500"
					/>
				</div>
			</div>

			{/* 2. Tahun Ajaran */}
			<div className="min-w-[160px] flex-1 sm:max-w-[200px]">
				<label
					htmlFor="scores_academic_year_filter"
					className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
				>
					TAHUN AJARAN
				</label>
				<select
					id="scores_academic_year_filter"
					value={academicYearId}
					onChange={(e) => onAcademicYearChange(e.target.value)}
					className="h-9 w-full truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 transition-colors focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-200"
				>
					<option value="">Semua Tahun Ajaran</option>
					{academicYears.map((ay) => (
						<option key={ay.id} value={ay.id}>
							{ay.label}
						</option>
					))}
				</select>
			</div>

			{/* 3. Pilih Kelas */}
			<div className="min-w-[160px] flex-1 sm:max-w-[210px]">
				<label
					htmlFor="scores_class_filter"
					className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
				>
					KELAS ({classes.length})
				</label>
				<select
					id="scores_class_filter"
					value={classId}
					onChange={(e) => onClassChange(e.target.value)}
					className="h-9 w-full truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 transition-colors focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-200"
				>
					<option value="">Semua Kelas</option>
					{classes.map((cls) => (
						<option key={cls.id} value={cls.id}>
							{cls.name}
						</option>
					))}
				</select>
			</div>

			{/* 4. Pilih Mata Ujian */}
			<div className="min-w-[190px] flex-1 sm:max-w-[240px]">
				<label
					htmlFor="scores_exam_filter"
					className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
				>
					MATA UJIAN ({examinations.length})
				</label>
				<select
					id="scores_exam_filter"
					value={examinationId}
					onChange={(e) => onExaminationChange(e.target.value)}
					className="h-9 w-full truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 transition-colors focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-200"
				>
					<option value="">Semua Ujian</option>
					{examinations.map((exam) => {
						const subject = exam.classSubject?.subject?.name;
						const cls = exam.classSubject?.class?.name;
						const suffix = [subject, cls].filter(Boolean).join(" • ");
						return (
							<option key={exam.id} value={exam.id}>
								{suffix ? `${exam.title} (${suffix})` : exam.title}
							</option>
						);
					})}
				</select>
			</div>

			{/* 5. Status Nilai */}
			<div className="min-w-[150px] sm:max-w-[175px]">
				<label
					htmlFor="scores_status_filter"
					className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
				>
					STATUS NILAI
				</label>
				<div className="relative">
					<Filter className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
					<select
						id="scores_status_filter"
						value={statusFilter}
						onChange={(e) =>
							onStatusFilterChange(e.target.value as ScoreStatusFilterType)
						}
						className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-800 transition-colors focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-200"
					>
						<option value="all">Semua Status</option>
						<option value="graded">Sudah Dinilai</option>
						<option value="ungraded">Belum Dinilai</option>
					</select>
				</div>
			</div>

			{/* 6. Tombol Reset */}
			<div className="flex flex-col justify-end">
				<span
					aria-hidden="true"
					className="mb-1 block select-none text-[10px] font-bold uppercase tracking-wider text-transparent"
				>
					RESET
				</span>
				<button
					type="button"
					onClick={onReset}
					title="Reset filter & pencarian"
					aria-label="Reset filter & pencarian"
					className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
				>
					<RotateCcw className="size-3.5" />
				</button>
			</div>
		</div>
	);
};
