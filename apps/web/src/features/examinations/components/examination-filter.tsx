import { RotateCcw, Search } from "lucide-react";
import type React from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ExaminationTypeSelect } from "@/features/examination-types/components/ExaminationTypeSelect";
import type { ExaminationStatusFilter } from "../types";

interface ExaminationFilterProps {
	search: string;
	academicYearId: string;
	classId: string;
	subjectId: string;
	examinationTypeId: string;
	status: ExaminationStatusFilter;
	academicYears: { id: string; academic_year: string; is_active: boolean }[];
	classes: { id: string; name: string }[];
	subjects: { id: string; name: string }[];
	onSearch: (value: string) => void;
	onAcademicYear: (value: string) => void;
	onClass: (value: string) => void;
	onSubject: (value: string) => void;
	onExaminationType: (value: string) => void;
	onStatus: (value: ExaminationStatusFilter) => void;
	onReset: () => void;
}

const fieldSelectClass =
	"h-10 w-full truncate rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 transition-colors focus:border-blue-500 focus:outline-none dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200";

export const ExaminationFilter: React.FC<ExaminationFilterProps> = (props) => (
	<div className="flex flex-wrap items-end gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
		{/* 1. Search */}
		<div className="min-w-[220px] flex-[1.5]">
			<label
				htmlFor="examination_search"
				className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
			>
				Pencarian
			</label>
			<div className="relative">
				<Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
				<Input
					id="examination_search"
					value={props.search}
					onChange={(event) => props.onSearch(event.target.value)}
					placeholder="Cari judul atau deskripsi ujian..."
					className="h-10 w-full rounded-xl border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus-visible:ring-0 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200 dark:placeholder:text-slate-500"
				/>
			</div>
		</div>

		{/* 2. Tahun Ajaran */}
		<FilterSelect
			id="examination_academic_year"
			label="Tahun Ajaran"
			value={props.academicYearId}
			onChange={props.onAcademicYear}
			className="min-w-[165px] flex-1"
		>
			<option value="">Semua Tahun Ajaran Aktif</option>
			{props.academicYears.map((item) => (
				<option key={item.id} value={item.id}>
					{item.academic_year}
					{item.is_active ? " (Aktif)" : ""}
				</option>
			))}
		</FilterSelect>

		{/* 3. Kelas */}
		<FilterSelect
			id="examination_class"
			label="Kelas"
			value={props.classId}
			onChange={props.onClass}
			className="min-w-[135px] flex-1"
		>
			<option value="">Semua Kelas</option>
			{props.classes.map((item) => (
				<option key={item.id} value={item.id}>
					{item.name}
				</option>
			))}
		</FilterSelect>

		{/* 4. Mata Pelajaran */}
		<FilterSelect
			id="examination_subject"
			label="Mata Pelajaran"
			value={props.subjectId}
			onChange={props.onSubject}
			className="min-w-[160px] flex-1"
		>
			<option value="">Semua Mata Pelajaran</option>
			{props.subjects.map((item) => (
				<option key={item.id} value={item.id}>
					{item.name}
				</option>
			))}
		</FilterSelect>

		<div className="min-w-[160px] flex-1">
			<label
				htmlFor="examination_type"
				className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
			>
				Jenis Ujian
			</label>
			<ExaminationTypeSelect
				filter
				id="examination_type"
				value={props.examinationTypeId}
				onChange={(e) => props.onExaminationType(e.target.value)}
				className={fieldSelectClass}
			/>
		</div>

		{/* 6. Status */}
		<FilterSelect
			id="examination_status"
			label="Status"
			value={props.status}
			onChange={(value) => props.onStatus(value as ExaminationStatusFilter)}
			className="min-w-[130px] flex-1"
		>
			<option value="">Semua Status</option>
			<option value="upcoming">Akan Datang</option>
			<option value="completed">Selesai</option>
		</FilterSelect>

		{/* 7. Reset Filter */}
		<button
			type="button"
			onClick={props.onReset}
			title="Reset seluruh filter"
			aria-label="Reset Filter"
			className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-950/50"
		>
			<RotateCcw className="size-4" />
		</button>
	</div>
);

function FilterSelect({
	id,
	label,
	value,
	onChange,
	className = "",
	children,
}: {
	id: string;
	label: string;
	value: string;
	onChange: (value: string) => void;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<div className={`min-w-0 ${className}`}>
			<label
				htmlFor={id}
				className="mb-1 block whitespace-nowrap text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
			>
				{label}
			</label>
			<Select
				id={id}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				className={fieldSelectClass}
			>
				{children}
			</Select>
		</div>
	);
}
