import {
	BookOpen,
	Calendar,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	ChevronUp,
	Edit3,
	Eye,
	FileText,
	MessageSquareText,
	Plus,
	UserCheck,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import type {
	ExaminationParticipantRow,
	ExaminationScoreItem,
	StandardGrade,
} from "../types";
import {
	formatDateOnly,
	formatDateTime,
	formatScore,
	resolveGradeFromScore,
} from "../utils/grade-resolver";

interface ExaminationScoresCardsProps {
	rows: ExaminationParticipantRow[];
	totalCount: number;
	page: number;
	limit: number;
	onPageChange: (page: number) => void;
	onLimitChange: (limit: number) => void;
	grades: StandardGrade[];
	onOpenInputForRow: (row: ExaminationParticipantRow) => void;
	onOpenAuditForRow: (
		scoreItem: ExaminationScoreItem,
		row: ExaminationParticipantRow,
	) => void;
	isLoading?: boolean;
}

interface SubjectGroup {
	subjectKey: string;
	subjectName: string;
	rows: ExaminationParticipantRow[];
	classNames: string[];
	examTitles: string[];
	gradedCount: number;
	averageScore: number | null;
}

const FALLBACK_SUBJECT_NAME = "Mata Pelajaran Umum";

export const ExaminationScoresCards: React.FC<ExaminationScoresCardsProps> = ({
	rows,
	totalCount,
	page,
	limit,
	onPageChange,
	onLimitChange,
	grades,
	onOpenInputForRow,
	onOpenAuditForRow,
	isLoading = false,
}) => {
	const [collapsedSubjects, setCollapsedSubjects] = useState<
		Record<string, boolean>
	>({});

	const totalPages = Math.max(1, Math.ceil(totalCount / limit));
	const startIdx = totalCount === 0 ? 0 : (page - 1) * limit + 1;
	const endIdx = Math.min(page * limit, totalCount);

	const subjectGroups: SubjectGroup[] = useMemo(() => {
		const groupsMap = new Map<string, ExaminationParticipantRow[]>();

		for (const row of rows) {
			const subjectName = row.subjectName?.trim() || FALLBACK_SUBJECT_NAME;
			const existing = groupsMap.get(subjectName);
			if (existing) {
				existing.push(row);
			} else {
				groupsMap.set(subjectName, [row]);
			}
		}

		return Array.from(groupsMap.entries()).map(([subjectName, groupRows]) => {
			const classSet = new Set<string>();
			const examSet = new Set<string>();
			let gradedCount = 0;
			let scoreSum = 0;

			for (const item of groupRows) {
				if (item.className) classSet.add(item.className);
				if (item.examinationTitle) examSet.add(item.examinationTitle);
				if (item.scoreRecord && item.scoreRecord.score !== null) {
					gradedCount += 1;
					scoreSum += Number(item.scoreRecord.score);
				}
			}

			return {
				subjectKey: subjectName.toLowerCase(),
				subjectName,
				rows: groupRows,
				classNames: Array.from(classSet),
				examTitles: Array.from(examSet),
				gradedCount,
				averageScore: gradedCount > 0 ? scoreSum / gradedCount : null,
			};
		});
	}, [rows]);

	const toggleSubject = (subjectKey: string) => {
		setCollapsedSubjects((prev) => ({
			...prev,
			[subjectKey]: !prev[subjectKey],
		}));
	};

	if (isLoading) {
		return (
			<div className="space-y-4">
				{[1, 2].map((groupIdx) => (
					<div
						key={groupIdx}
						className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#111927]"
					>
						<div className="mb-4 flex items-center justify-between">
							<div className="h-6 w-48 animate-pulse rounded-md bg-slate-100 dark:bg-slate-800/60" />
							<div className="h-6 w-28 animate-pulse rounded-full bg-slate-100 dark:bg-slate-800/60" />
						</div>
						<div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
							{[1, 2, 3].map((cardIdx) => (
								<div
									key={cardIdx}
									className="h-40 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/50"
								/>
							))}
						</div>
					</div>
				))}
			</div>
		);
	}

	if (totalCount === 0) {
		return (
			<div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-800 dark:bg-[#111927]/60">
				<FileText className="size-9 text-slate-400 dark:text-slate-600" />
				<h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
					Belum ada peserta atau nilai ujian
				</h3>
				<p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
					Tidak ada data siswa yang mengikuti ujian sesuai filter saat ini.
					Pastikan ujian dan peserta kelas sudah terdaftar, atau ubah filter
					tahun ajaran / kelas.
				</p>
			</div>
		);
	}

	return (
		<div className="space-y-4">
			{/* Daftar Kartu Per Mata Pelajaran */}
			{subjectGroups.map((group) => {
				const isCollapsed = Boolean(collapsedSubjects[group.subjectKey]);
				const averageGrade = resolveGradeFromScore(group.averageScore, grades);
				const progressPct =
					group.rows.length > 0
						? Math.round((group.gradedCount / group.rows.length) * 100)
						: 0;

				return (
					<section
						key={group.subjectKey}
						aria-label={`Kartu nilai mata pelajaran ${group.subjectName}`}
						className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800/80 dark:bg-[#111927]"
					>
						{/* Header Kartu Mata Pelajaran */}
						<div className="flex flex-col gap-3 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800/80 dark:bg-[#0c1322]/70 sm:flex-row sm:items-center sm:justify-between sm:px-5">
							<div className="flex items-start gap-3">
								<div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/80 bg-blue-50 text-blue-600 dark:border-blue-500/30 dark:bg-blue-950/60 dark:text-blue-400">
									<BookOpen className="size-5" />
								</div>
								<div className="min-w-0">
									<div className="flex flex-wrap items-center gap-2">
										<h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
											{group.subjectName}
										</h2>
										<span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
											{group.rows.length} Peserta
										</span>
									</div>
									<p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
										{group.classNames.length > 0
											? group.classNames.join(", ")
											: "Semua Kelas"}
										{group.examTitles.length > 0
											? ` • ${group.examTitles.length} Ujian`
											: ""}
									</p>
								</div>
							</div>

							<div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
								{/* Progres Penilaian Mapel */}
								<div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 dark:border-slate-800 dark:bg-[#111927]">
									<div className="text-right">
										<p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
											Progress Nilai
										</p>
										<p className="text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">
											{group.gradedCount} / {group.rows.length} Dinilai (
											{progressPct}%)
										</p>
									</div>
								</div>

								{/* Rata-rata Nilai Mapel */}
								<div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 dark:border-slate-800 dark:bg-[#111927]">
									<div>
										<p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
											Rata-rata
										</p>
										<div className="flex items-center gap-1.5">
											<span className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
												{group.averageScore !== null
													? formatScore(group.averageScore)
													: "-"}
											</span>
											{group.averageScore !== null && (
												<span
													className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-bold ${averageGrade.colorBadge.bg} ${averageGrade.colorBadge.text} ${averageGrade.colorBadge.border}`}
												>
													{averageGrade.grade}
												</span>
											)}
										</div>
									</div>
								</div>

								{/* Tombol Collapse / Expand */}
								<button
									type="button"
									onClick={() => toggleSubject(group.subjectKey)}
									aria-expanded={!isCollapsed}
									aria-label={
										isCollapsed
											? `Tampilkan daftar nilai ${group.subjectName}`
											: `Sembunyikan daftar nilai ${group.subjectName}`
									}
									className="inline-flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#111927] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
								>
									{isCollapsed ? (
										<ChevronDown className="size-4" />
									) : (
										<ChevronUp className="size-4" />
									)}
								</button>
							</div>
						</div>

						{/* Body Kartu: Grid Kartu Nilai Siswa per Mata Pelajaran */}
						{!isCollapsed && (
							<div className="p-4 sm:p-5">
								<div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
									{group.rows.map((row) => {
										const scoreRecord = row.scoreRecord;
										const hasScore =
											scoreRecord !== null &&
											scoreRecord !== undefined &&
											scoreRecord.score !== null;
										const numericScore = hasScore ? scoreRecord.score : null;
										const gradeResult = resolveGradeFromScore(
											numericScore,
											grades,
										);

										const initials = row.fullName
											.split(" ")
											.filter(Boolean)
											.map((n) => n[0])
											.slice(0, 2)
											.join("")
											.toUpperCase();

										const graderName =
											scoreRecord?.grader?.profile?.fullName ||
											scoreRecord?.grader?.email ||
											(hasScore ? "Penguji / Admin" : "-");

										return (
											<article
												key={row.rowKey}
												className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/40 p-4 transition-all hover:border-blue-300/80 hover:bg-white hover:shadow-xs dark:border-slate-800 dark:bg-[#0c1322]/60 dark:hover:border-blue-500/40 dark:hover:bg-[#0e1729]"
											>
												<div className="space-y-3">
													{/* Identitas Siswa + Skor & Predikat */}
													<div className="flex items-start justify-between gap-3">
														<div className="flex min-w-0 items-center gap-2.5">
															<div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-100/80 text-xs font-bold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
																{initials || "S"}
															</div>
															<div className="min-w-0">
																<p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
																	{row.fullName}
																</p>
																<p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
																	NIS: {row.studentNumber}
																	{row.className ? ` • ${row.className}` : ""}
																</p>
															</div>
														</div>

														{/* Skor & Badge Predikat */}
														<div className="flex shrink-0 flex-col items-end gap-1">
															{hasScore ? (
																<span className="text-lg font-extrabold leading-none tabular-nums text-slate-900 dark:text-white">
																	{formatScore(numericScore)}
																</span>
															) : (
																<span className="text-base font-semibold leading-none text-slate-400 dark:text-slate-500">
																	-
																</span>
															)}
															<span
																title={
																	gradeResult.description
																		? `${gradeResult.description} (Rentang: ${gradeResult.scoreRangeText})`
																		: undefined
																}
																className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${gradeResult.colorBadge.bg} ${gradeResult.colorBadge.text} ${gradeResult.colorBadge.border}`}
															>
																{gradeResult.grade}
															</span>
														</div>
													</div>

													{/* Informasi Ujian */}
													<div className="rounded-lg border border-slate-200/70 bg-white/80 px-3 py-2 dark:border-slate-800/80 dark:bg-[#111927]/80">
														<div className="flex flex-wrap items-center justify-between gap-1.5">
															<p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
																{row.examinationTitle}
															</p>
															{row.assignmentTypeName && (
																<span className="inline-flex items-center rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
																	{row.assignmentTypeName}
																</span>
															)}
														</div>
														{row.examinationDate && (
															<p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
																<Calendar className="size-3 shrink-0" />
																<span>
																	{formatDateOnly(row.examinationDate)}
																</span>
															</p>
														)}
													</div>

													{/* Catatan Penguji */}
													<div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
														<MessageSquareText className="mt-0.5 size-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
														{scoreRecord?.notes ? (
															<p
																title={scoreRecord.notes}
																className="line-clamp-2 text-xs text-slate-700 dark:text-slate-200"
															>
																{scoreRecord.notes}
															</p>
														) : (
															<p className="text-xs italic text-slate-400 dark:text-slate-500">
																Tidak ada catatan
															</p>
														)}
													</div>
												</div>

												{/* Footer Kartu Siswa: Penilai & Tombol Aksi */}
												<div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800/80">
													<div className="min-w-0">
														{hasScore ? (
															<div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
																<UserCheck className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
																<div className="min-w-0">
																	<p className="truncate font-medium text-slate-700 dark:text-slate-200">
																		{graderName}
																	</p>
																	<p className="truncate text-[10px] text-slate-400 dark:text-slate-500">
																		{formatDateTime(scoreRecord?.gradedAt)}
																	</p>
																</div>
															</div>
														) : (
															<span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
																Belum dinilai
															</span>
														)}
													</div>

													<div className="flex shrink-0 items-center gap-1.5">
														{hasScore && scoreRecord && (
															<button
																type="button"
																onClick={() =>
																	onOpenAuditForRow(scoreRecord, row)
																}
																title="Lihat Metadata Audit"
																aria-label="Lihat Metadata Audit"
																className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-[#111927] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
															>
																<Eye className="size-3.5" />
															</button>
														)}

														<button
															type="button"
															onClick={() => onOpenInputForRow(row)}
															className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
																hasScore
																	? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111927] dark:text-slate-200 dark:hover:bg-slate-800"
																	: "bg-blue-600 text-white hover:bg-blue-500"
															}`}
														>
															{hasScore ? (
																<>
																	<Edit3 className="size-3" />
																	<span>Edit Nilai</span>
																</>
															) : (
																<>
																	<Plus className="size-3" />
																	<span>Input Nilai</span>
																</>
															)}
														</button>
													</div>
												</div>
											</article>
										);
									})}
								</div>
							</div>
						)}
					</section>
				);
			})}

			{/* Footer Pagination */}
			<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-500 shadow-xs dark:border-slate-800/80 dark:bg-[#111927] dark:text-slate-400">
				<div className="flex items-center gap-2">
					<span>
						Menampilkan{" "}
						<strong className="text-slate-700 dark:text-slate-200">
							{startIdx}–{endIdx}
						</strong>{" "}
						dari{" "}
						<strong className="text-slate-700 dark:text-slate-200">
							{totalCount}
						</strong>{" "}
						data ({subjectGroups.length} mata pelajaran)
					</span>
					<select
						aria-label="Jumlah baris per halaman"
						value={limit}
						onChange={(e) => onLimitChange(Number(e.target.value))}
						className="h-7 rounded-md border border-slate-200 bg-slate-50 px-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-200"
					>
						<option value={10}>10 / hal</option>
						<option value={25}>25 / hal</option>
						<option value={50}>50 / hal</option>
						<option value={100}>100 / hal</option>
					</select>
				</div>

				{totalPages > 1 && (
					<div className="flex items-center gap-1.5">
						<button
							type="button"
							disabled={page <= 1}
							onClick={() => onPageChange(Math.max(1, page - 1))}
							className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-200 dark:hover:bg-slate-800"
						>
							<ChevronLeft className="size-3.5" />
							<span>Sebelumnya</span>
						</button>
						<span className="px-2 text-xs font-medium text-slate-600 dark:text-slate-300">
							{page} / {totalPages}
						</span>
						<button
							type="button"
							disabled={page >= totalPages}
							onClick={() => onPageChange(Math.min(totalPages, page + 1))}
							className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-200 dark:hover:bg-slate-800"
						>
							<span>Berikutnya</span>
							<ChevronRight className="size-3.5" />
						</button>
					</div>
				)}
			</div>
		</div>
	);
};
