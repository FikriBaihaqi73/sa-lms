import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, FileText } from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import type { ExaminationOption, ExaminationParticipantRow, ExaminationScoreItem, StandardGrade } from "../types";
import { formatDateOnly, formatDateTime, formatScore, resolveGradeFromScore } from "../utils/grade-resolver";

interface Props {
	examinations: ExaminationOption[];
	rows: ExaminationParticipantRow[];
	page: number;
	limit: number;
	onPageChange: (page: number) => void;
	onLimitChange: (limit: number) => void;
	grades: StandardGrade[];
	onOpenInputForRow: (row: ExaminationParticipantRow) => void;
	onOpenAuditForRow: (score: ExaminationScoreItem, row: ExaminationParticipantRow) => void;
	isLoading?: boolean;
}

export const ExaminationScoresCards: React.FC<Props> = ({ examinations, rows, page, limit, onPageChange, onLimitChange, grades, onOpenInputForRow, onOpenAuditForRow, isLoading = false }) => {
	const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
	const filtered = examinations;
	const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
	const visible = filtered.slice((page - 1) * limit, page * limit);
	const rowsByExam = useMemo(() => {
		const groups = new Map<string, ExaminationParticipantRow[]>();
		for (const row of rows) groups.set(row.examinationId, [...(groups.get(row.examinationId) ?? []), row]);
		return groups;
	}, [rows]);

	if (isLoading) return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Memuat daftar ujian">{[1,2,3].map((key) => <div key={key} className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927]" />)}</div>;
	if (filtered.length === 0) return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111927]"><FileText className="mx-auto size-8 text-slate-400"/><h2 className="mt-3 text-sm font-semibold">Belum ada ujian</h2><p className="mt-1 text-xs text-slate-500">Ubah filter tahun ajaran atau kelas untuk melihat ujian.</p></div>;

	return <div className="space-y-4">
		<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
			{visible.map((exam) => {
				const examRows = rowsByExam.get(exam.id) ?? [];
				const graded = examRows.filter((row) => row.scoreRecord?.score != null);
				const average = graded.length ? graded.reduce((sum, row) => sum + Number(row.scoreRecord?.score), 0) / graded.length : null;
				const key = exam.id;
				const isCollapsed = Boolean(collapsed[key]);
				const subject = exam.classSubject?.subject?.name ?? "Mata pelajaran";
				const className = exam.classSubject?.class?.name ?? "Kelas";
				const year = exam.classSubject?.academic_year?.academic_year ?? "Tahun ajaran tidak tersedia";
				return <article key={exam.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927]">
					<div className="border-l-4 border-blue-500 p-4 sm:p-5">
						<div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-base font-bold text-slate-900 dark:text-white">{exam.title}</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{subject} - {className}</p></div><button type="button" onClick={() => setCollapsed((current) => ({ ...current, [key]: !current[key] }))} aria-expanded={!isCollapsed} aria-label={`${isCollapsed ? "Tampilkan" : "Sembunyikan"} daftar siswa ${exam.title}`} className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">{isCollapsed ? <ChevronDown className="size-4"/> : <ChevronUp className="size-4"/>}</button></div>
						<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{year} <span className="mx-1">•</span> {exam.examinationDate ? formatDateOnly(exam.examinationDate) : "Tanggal belum ditentukan"}</p>
						<div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800"><div><p className="text-xs text-slate-500">Progres penilaian</p><p className="mt-0.5 text-sm font-semibold tabular-nums">Dinilai {graded.length} dari {examRows.length}</p></div><div><p className="text-xs text-slate-500">Rata-rata</p><p className="mt-0.5 text-sm font-semibold tabular-nums">{average === null ? "-" : formatScore(average)}</p></div></div>
					</div>
					{!isCollapsed && <div className="border-t border-slate-100 p-3 dark:border-slate-800 sm:p-4">{examRows.length === 0 ? <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-xs text-slate-500 dark:bg-[#0c1322]">Belum ada peserta untuk ujian ini.</p> : <div className="space-y-2">{examRows.map((row) => {
						const hasScore = row.scoreRecord?.score != null;
						const grade = resolveGradeFromScore(hasScore ? row.scoreRecord?.score ?? null : null, grades);
						return <div key={row.rowKey} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-[#0c1322]/60"><div className="min-w-0"><p className="truncate text-sm font-semibold">{row.fullName}</p><p className="text-xs text-slate-500">NIS: {row.studentNumber} · {hasScore ? `Dinilai ${formatDateTime(row.scoreRecord?.gradedAt)}` : "Belum dinilai"}</p></div><div className="flex items-center gap-2"><span className="text-sm font-bold tabular-nums">{hasScore ? formatScore(row.scoreRecord?.score ?? null) : "-"}</span><span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${grade.colorBadge.bg} ${grade.colorBadge.text} ${grade.colorBadge.border}`}>{grade.grade}</span>{hasScore && row.scoreRecord && <button type="button" onClick={() => onOpenAuditForRow(row.scoreRecord as ExaminationScoreItem, row)} aria-label={`Lihat audit nilai ${row.fullName}`} className="rounded-md border border-slate-200 p-1.5 dark:border-slate-700">Audit</button>}<button type="button" onClick={() => onOpenInputForRow(row)} className="rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500">{hasScore ? "Edit nilai" : "Input nilai"}</button></div></div>;
					})}</div>}</div>}
				</article>;
			})}
		</div>
		<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#111927]"><span>Menampilkan {(page - 1) * limit + 1}–{Math.min(page * limit, filtered.length)} dari {filtered.length} ujian</span><div className="flex items-center gap-2"><select aria-label="Jumlah ujian per halaman" value={limit} onChange={(event) => onLimitChange(Number(event.target.value))} className="h-8 rounded-md border border-slate-200 bg-white px-2 dark:border-slate-700 dark:bg-[#0c1322]"><option value={10}>10 / hal</option><option value={25}>25 / hal</option><option value={50}>50 / hal</option><option value={100}>100 / hal</option></select><button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Halaman sebelumnya" className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40 dark:border-slate-700"><ChevronLeft className="size-4"/></button><span>{page} / {totalPages}</span><button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="Halaman berikutnya" className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40 dark:border-slate-700"><ChevronRight className="size-4"/></button></div></div>
	</div>;
};
