import {
	ChevronLeft,
	ChevronRight,
	Edit3,
	Eye,
	FileText,
	Plus,
} from "lucide-react";
import type React from "react";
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

interface ExaminationScoresTableProps {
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

export const ExaminationScoresTable: React.FC<ExaminationScoresTableProps> = ({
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
	const totalPages = Math.max(1, Math.ceil(totalCount / limit));
	const startIdx = totalCount === 0 ? 0 : (page - 1) * limit + 1;
	const endIdx = Math.min(page * limit, totalCount);

	if (isLoading) {
		return (
			<div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#111927]">
				<div className="space-y-2.5">
					{[1, 2, 3, 4, 5].map((i) => (
						<div
							key={i}
							className="h-12 w-full animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/50"
						/>
					))}
				</div>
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
		<div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800/80 dark:bg-[#111927]">
			<div className="overflow-x-auto">
				<table className="w-full min-w-[960px] text-left text-xs">
					<thead className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#0c1322]/90 dark:text-slate-400">
						<tr>
							<th scope="col" className="px-4 py-3">
								Siswa / Mahasiswa
							</th>
							<th scope="col" className="px-4 py-3">
								Ujian & Mata Pelajaran
							</th>
							<th scope="col" className="px-4 py-3 text-center">
								Skor
							</th>
							<th scope="col" className="px-4 py-3 text-center">
								Predikat
							</th>
							<th scope="col" className="px-4 py-3">
								Catatan Penguji
							</th>
							<th scope="col" className="px-4 py-3">
								Penilai & Waktu
							</th>
							<th scope="col" className="px-4 py-3 text-right">
								Aksi
							</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
						{rows.map((row) => {
							const scoreRecord = row.scoreRecord;
							const hasScore =
								scoreRecord !== null &&
								scoreRecord !== undefined &&
								scoreRecord.score !== null;
							const numericScore = hasScore ? scoreRecord.score : null;
							const gradeResult = resolveGradeFromScore(numericScore, grades);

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

							const subjectClassMeta = [row.subjectName, row.className]
								.filter(Boolean)
								.join(" • ");

							return (
								<tr
									key={row.rowKey}
									className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/35"
								>
									{/* 1. Siswa */}
									<td className="px-4 py-3">
										<div className="flex items-center gap-3">
											<div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-100/80 text-[11px] font-bold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
												{initials || "S"}
											</div>
											<div className="min-w-0">
												<p className="font-semibold text-slate-900 dark:text-white">
													{row.fullName}
												</p>
												<p className="text-[11px] text-slate-500 dark:text-slate-400">
													NIS: {row.studentNumber}
												</p>
											</div>
										</div>
									</td>

									{/* 2. Ujian & Mata Pelajaran */}
									<td className="px-4 py-3">
										<div className="min-w-0">
											<div className="flex flex-wrap items-center gap-1.5">
												<p className="font-semibold text-slate-900 dark:text-slate-100">
													{row.examinationTitle}
												</p>
												{row.examinationTypeName && (
													<span className="inline-flex items-center rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
														{row.examinationTypeName}
													</span>
												)}
											</div>
											<p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
												{subjectClassMeta || "-"}
												{row.examinationDate
													? ` • ${formatDateOnly(row.examinationDate)}`
													: ""}
											</p>
										</div>
									</td>

									{/* 3. Skor */}
									<td className="px-4 py-3 text-center">
										{hasScore ? (
											<span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
												{formatScore(numericScore)}
											</span>
										) : (
											<span className="font-medium text-slate-400 dark:text-slate-500">
												-
											</span>
										)}
									</td>

									{/* 4. Predikat */}
									<td className="px-4 py-3 text-center">
										<span
											title={
												gradeResult.description
													? `${gradeResult.description} (Rentang: ${gradeResult.scoreRangeText})`
													: undefined
											}
											className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${gradeResult.colorBadge.bg} ${gradeResult.colorBadge.text} ${gradeResult.colorBadge.border}`}
										>
											{gradeResult.grade}
										</span>
									</td>

									{/* 5. Catatan Penguji */}
									<td className="max-w-[200px] truncate px-4 py-3 text-slate-600 dark:text-slate-300">
										{scoreRecord?.notes ? (
											<span title={scoreRecord.notes}>{scoreRecord.notes}</span>
										) : (
											<span className="italic text-slate-400 dark:text-slate-500">
												Tidak ada catatan
											</span>
										)}
									</td>

									{/* 6. Penilai & Waktu */}
									<td className="px-4 py-3">
										{hasScore ? (
											<div>
												<p className="font-medium text-slate-800 dark:text-slate-200">
													{graderName}
												</p>
												<p className="text-[11px] text-slate-400 dark:text-slate-500">
													{formatDateTime(scoreRecord?.gradedAt)}
												</p>
											</div>
										) : (
											<span className="text-slate-400 dark:text-slate-500">
												-
											</span>
										)}
									</td>

									{/* 7. Aksi */}
									<td className="px-4 py-3 text-right whitespace-nowrap">
										<div className="flex items-center justify-end gap-1.5">
											{hasScore && scoreRecord && (
												<button
													type="button"
													onClick={() => onOpenAuditForRow(scoreRecord, row)}
													title="Lihat Metadata Audit"
													aria-label="Lihat Metadata Audit"
													className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
												>
													<Eye className="size-3.5" />
												</button>
											)}

											<button
												type="button"
												onClick={() => onOpenInputForRow(row)}
												className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
													hasScore
														? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-200 dark:hover:bg-slate-800"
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
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>

			{/* Footer Pagination */}
			<div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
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
						data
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
