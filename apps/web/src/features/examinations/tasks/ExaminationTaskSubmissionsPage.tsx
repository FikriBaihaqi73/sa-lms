import { useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	CheckCircle2,
	ClipboardCheck,
	Clock,
	Search,
	Sparkles,
	Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useDebounce } from "@/hooks/useDebounce";
import { ApiError } from "@/lib/api";
import {
	useExaminationTask,
	useExaminationTaskSubmissionDetail,
	useExaminationTaskSubmissions,
	useGradeExaminationTaskSubmission,
} from "./hooks";
import type {
	ExaminationTaskSubmissionAnswer,
	ExaminationTaskSubmissionListItem,
	ExaminationTaskSubmissionStatus,
} from "./types";

interface ExaminationTaskSubmissionsPageProps {
	examinationId: string;
	taskId: string;
}

function errorMessage(error: unknown): string {
	return error instanceof ApiError
		? error.message
		: error instanceof Error
			? error.message
			: "Terjadi kesalahan. Silakan coba lagi.";
}

function formatDate(value: string | null): string {
	if (!value) return "-";
	return new Intl.DateTimeFormat("id-ID", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));
}

function statusBadge(status: ExaminationTaskSubmissionStatus) {
	if (status === "graded") {
		return (
			<span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-400">
				<CheckCircle2 className="size-3" />
				Selesai Dinilai
			</span>
		);
	}
	if (status === "pending_manual_grading") {
		return (
			<span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-500/30 dark:bg-amber-950/50 dark:text-amber-300">
				<Clock className="size-3" />
				Menunggu Nilai Esai
			</span>
		);
	}
	return (
		<span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
			Sedang Dikerjakan
		</span>
	);
}

interface EssayDraft {
	earnedPoints: string;
	graderNotes: string;
}

export function ExaminationTaskSubmissionsPage({
	examinationId,
	taskId,
}: ExaminationTaskSubmissionsPageProps) {
	const navigate = useNavigate();
	const [search, setSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState<
		ExaminationTaskSubmissionStatus | ""
	>("");
	const [page, setPage] = useState(1);
	const [selectedSubmission, setSelectedSubmission] =
		useState<ExaminationTaskSubmissionListItem | null>(null);
	const [essayDrafts, setEssayDrafts] = useState<Record<string, EssayDraft>>({});
	const [feedbackDraft, setFeedbackDraft] = useState<string | undefined>(undefined);

	const debouncedSearch = useDebounce(search, 350);
	const taskQuery = useExaminationTask(examinationId, taskId);
	const submissionsQuery = useExaminationTaskSubmissions(examinationId, taskId, {
		page,
		limit: 10,
		search: debouncedSearch,
		status: statusFilter,
	});
	const detailQuery = useExaminationTaskSubmissionDetail(
		examinationId,
		taskId,
		selectedSubmission?.id ?? "",
	);
	const gradeMutation = useGradeExaminationTaskSubmission(examinationId, taskId);

	const detail = detailQuery.data;
	const feedback = feedbackDraft ?? detail?.feedback ?? "";
	const essayAnswers = useMemo(
		() =>
			detail?.answers.filter((answer) => answer.requiresManualGrading) ?? [],
		[detail],
	);

	const previewAccumulated = useMemo(() => {
		if (!detail) return { manual: 0, total: 0, percentage: 0 };
		const manual = essayAnswers.reduce((sum, ans) => {
			const raw =
				essayDrafts[ans.questionId]?.earnedPoints ??
				String(ans.earnedPoints ?? 0);
			const val = Number(raw);
			return sum + (Number.isFinite(val) ? val : 0);
		}, 0);
		const total = Math.round((detail.autoScore + manual) * 100) / 100;
		const percentage =
			detail.maxScore > 0
				? Math.round((total / detail.maxScore) * 10000) / 100
				: 0;
		return {
			manual: Math.round(manual * 100) / 100,
			total,
			percentage,
		};
	}, [detail, essayAnswers, essayDrafts]);

	const handleSaveGrades = async () => {
		if (!detail || essayAnswers.length === 0) return;

		const grades: Array<{
			questionId: string;
			earnedPoints: number;
			graderNotes?: string | null;
		}> = [];

		for (const ans of essayAnswers) {
			const draft = essayDrafts[ans.questionId];
			const raw = draft?.earnedPoints ?? String(ans.earnedPoints ?? 0);
			const parsed = Number(raw);
			if (!Number.isFinite(parsed) || parsed < 0 || parsed > ans.question.points) {
				toast.error(
					`Poin esai "${ans.question.prompt}" harus antara 0 dan ${ans.question.points}.`,
				);
				return;
			}
			grades.push({
				questionId: ans.questionId,
				earnedPoints: parsed,
				graderNotes:
					(draft?.graderNotes ?? ans.graderNotes ?? "").trim() || null,
			});
		}

		try {
			const result = await gradeMutation.mutateAsync({
				submissionId: detail.id,
				input: {
					grades,
					feedback: feedback.trim() || null,
				},
			});
			toast.success(
				result.syncedToStudentGrades
					? "Penilaian disimpan dan otomatis tersinkron ke Nilai Siswa."
					: "Penilaian esai berhasil disimpan.",
			);
			setSelectedSubmission(null);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const stats = submissionsQuery.data?.stats ?? {
		total: 0,
		pendingManualGrading: 0,
		graded: 0,
		averagePercentageScore: null,
	};
	const rows = submissionsQuery.data?.data ?? [];

	const renderOptionSummary = (answer: ExaminationTaskSubmissionAnswer) => {
		const selectedSet = new Set(answer.selectedOptionIds);
		return (
			<div className="mt-2 space-y-1.5">
				{answer.question.options.map((option) => {
					const isSelected = selectedSet.has(option.id);
					return (
						<div
							key={option.id}
							className={`flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs ${
								option.isCorrect
									? "border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-700/50 dark:bg-emerald-950/30 dark:text-emerald-300"
									: isSelected
										? "border-rose-200 bg-rose-50/70 text-rose-800 dark:border-rose-700/50 dark:bg-rose-950/30 dark:text-rose-300"
										: "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-[#0c1322] dark:text-slate-400"
							}`}
						>
							<span>{option.label}</span>
							<span className="flex items-center gap-2 text-[10px] font-semibold">
								{isSelected && (
									<span className="rounded bg-blue-100 px-1.5 py-0.5 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
										Dipilih Siswa
									</span>
								)}
								{option.isCorrect && (
									<span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
										Kunci
									</span>
								)}
							</span>
						</div>
					);
				})}
			</div>
		);
	};

	return (
		<main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100 sm:p-6">
			<div className="mx-auto max-w-7xl space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() =>
								void navigate({
									to: "/examinations/$examinationId/tasks",
									params: { examinationId },
								})
							}
							className="mb-3 rounded-xl"
						>
							<ArrowLeft className="size-4" />
							Kembali ke Kelola Tugas
						</Button>
						<p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
							PENILAIAN TUGAS UJIAN
						</p>
						<h1 className="mt-1 text-2xl font-bold tracking-tight">
							{taskQuery.data?.title ?? "Memuat tugas ujian..."}
						</h1>
						<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
							Pilihan Ganda &amp; Kotak Centang dinilai otomatis. Setelah esai dinilai, akumulasi nilai akhir otomatis masuk ke halaman Nilai Siswa.
						</p>
					</div>
				</div>

				<div className="grid gap-3 sm:grid-cols-4">
					<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
						<p className="text-[11px] font-medium text-slate-500">Total Pengumpulan</p>
						<p className="mt-1 flex items-center gap-2 text-2xl font-bold">
							<Users className="size-5 text-blue-600" />
							{stats.total}
						</p>
					</div>
					<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
						<p className="text-[11px] font-medium text-slate-500">Menunggu Nilai Esai</p>
						<p className="mt-1 flex items-center gap-2 text-2xl font-bold text-amber-600">
							<Clock className="size-5" />
							{stats.pendingManualGrading}
						</p>
					</div>
					<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
						<p className="text-[11px] font-medium text-slate-500">Selesai &amp; Tersinkron</p>
						<p className="mt-1 flex items-center gap-2 text-2xl font-bold text-emerald-600">
							<CheckCircle2 className="size-5" />
							{stats.graded}
						</p>
					</div>
					<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
						<p className="text-[11px] font-medium text-slate-500">Rata-rata Nilai</p>
						<p className="mt-1 flex items-center gap-2 text-2xl font-bold text-blue-600">
							<Sparkles className="size-5" />
							{stats.averagePercentageScore ?? "-"}
						</p>
					</div>
				</div>

				<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-[#111927]">
					<div className="mb-4 flex flex-wrap items-center gap-3">
						<div className="relative min-w-[240px] flex-1">
							<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
							<Input
								aria-label="Cari siswa"
								placeholder="Cari nama atau NIS siswa..."
								value={search}
								onChange={(event) => {
									setSearch(event.target.value);
									setPage(1);
								}}
								className="pl-9"
							/>
						</div>
						<Select
							aria-label="Filter status penilaian"
							value={statusFilter}
							onChange={(event) => {
								setStatusFilter(
									event.target.value as ExaminationTaskSubmissionStatus | "",
								);
								setPage(1);
							}}
							className="w-56"
						>
							<option value="">Semua Status</option>
							<option value="pending_manual_grading">Menunggu Nilai Esai</option>
							<option value="graded">Selesai Dinilai</option>
						</Select>
					</div>

					<div className="overflow-x-auto">
						{submissionsQuery.isPending ? (
							<div className="py-12 text-center text-sm text-slate-500">
								Memuat daftar pengumpulan...
							</div>
						) : rows.length === 0 ? (
							<div className="py-12 text-center text-sm text-slate-500">
								Belum ada pengumpulan tugas ujian dari siswa.
							</div>
						) : (
							<table className="w-full min-w-[780px] text-left text-xs">
								<thead className="border-b border-slate-200 bg-slate-100/80 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-[#080d18] dark:text-slate-400">
									<tr>
										<th className="px-4 py-3">Siswa</th>
										<th className="px-4 py-3">Otomatis (PG/Centang)</th>
										<th className="px-4 py-3">Esai</th>
										<th className="px-4 py-3">Total Poin</th>
										<th className="px-4 py-3">Nilai Akhir</th>
										<th className="px-4 py-3">Status</th>
										<th className="px-4 py-3 text-right">Aksi</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
									{rows.map((row) => (
										<tr
											key={row.id}
											className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
										>
											<td className="px-4 py-3">
												<p className="font-semibold text-slate-900 dark:text-white">
													{row.student.profile?.fullName ?? "-"}
												</p>
												<p className="text-[11px] text-slate-500">
													NIS: {row.student.studentNumber} · Dikumpulkan{" "}
													{formatDate(row.submittedAt)}
												</p>
											</td>
											<td className="px-4 py-3 font-medium">{row.autoScore}</td>
											<td className="px-4 py-3 font-medium">{row.manualScore}</td>
											<td className="px-4 py-3 font-semibold">
												{row.totalScore} / {row.maxScore}
											</td>
											<td className="px-4 py-3 font-bold text-blue-600 dark:text-blue-400">
												{row.status === "graded" ? (
													row.percentageScore
												) : (
													<span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
														Belum lengkap ({row.percentageScore} sementara)
													</span>
												)}
											</td>
											<td className="px-4 py-3">{statusBadge(row.status)}</td>
											<td className="px-4 py-3 text-right">
												<Button
													type="button"
													size="sm"
													variant="outline"
													onClick={() => {
														setEssayDrafts({});
														setFeedbackDraft(undefined);
														setSelectedSubmission(row);
													}}
													className="h-8 rounded-lg"
												>
													<ClipboardCheck className="size-3.5" />
													{row.status === "pending_manual_grading"
														? "Nilai Esai"
														: "Lihat Rincian"}
												</Button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</div>
				</div>
			</div>

			<Dialog
				open={Boolean(selectedSubmission)}
				onOpenChange={(open) => {
					if (!open) {
						setSelectedSubmission(null);
						setEssayDrafts({});
						setFeedbackDraft(undefined);
					}
				}}
			>
				<DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
					<DialogHeader>
						<DialogTitle>
							Penilaian Jawaban —{" "}
							{selectedSubmission?.student.profile?.fullName ?? "Siswa"}
						</DialogTitle>
						<DialogDescription>
							Soal Pilihan Ganda dan Kotak Centang dinilai otomatis. Isi poin untuk soal Esai agar nilai akhir langsung tersinkron ke halaman Nilai Siswa.
						</DialogDescription>
					</DialogHeader>

					{detailQuery.isPending ? (
						<div className="py-8 text-center text-sm text-slate-500">
							Memuat rincian jawaban...
						</div>
					) : detail ? (
						<div className="space-y-4">
							<div className="grid gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs dark:border-blue-900/60 dark:bg-blue-950/30 sm:grid-cols-3">
								<div>
									<span className="text-slate-500">Otomatis (PG/Centang):</span>{" "}
									<strong className="text-slate-900 dark:text-white">
										{detail.autoScore}
									</strong>
								</div>
								<div>
									<span className="text-slate-500">Esai:</span>{" "}
									<strong className="text-slate-900 dark:text-white">
										{previewAccumulated.manual}
									</strong>
								</div>
								<div>
									<span className="text-slate-500">Akumulasi Akhir:</span>{" "}
									<strong className="text-blue-600 dark:text-blue-400">
										{previewAccumulated.total} / {detail.maxScore} (
										{previewAccumulated.percentage})
									</strong>
								</div>
							</div>

							{detail.answers.map((answer, idx) => (
								<div
									key={answer.id}
									className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
								>
									<div className="flex flex-wrap items-center justify-between gap-2">
										<p className="text-xs font-bold text-blue-600 dark:text-blue-400">
											Soal {idx + 1} · Bobot {answer.question.points} poin
										</p>
										{answer.requiresManualGrading ? (
											<span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
												Penilaian Manual (Esai)
											</span>
										) : (
											<span
												className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
													answer.isCorrect
														? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
														: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
												}`}
											>
												Otomatis: {answer.earnedPoints} / {answer.question.points}
											</span>
										)}
									</div>
									<p className="mt-1 text-sm font-semibold">
										{answer.question.prompt}
									</p>

									{answer.requiresManualGrading ? (
										<div className="mt-3 space-y-3">
											<div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs whitespace-pre-wrap dark:border-slate-800 dark:bg-[#0c1322]">
												{answer.textAnswer || "(Siswa tidak mengisi jawaban)"}
											</div>
											<div className="grid gap-3 sm:grid-cols-[160px_1fr]">
												<label className="text-xs font-medium">
													Poin Esai (maks. {answer.question.points})
													<Input
														type="number"
														min={0}
														max={answer.question.points}
														step="0.5"
														value={
															essayDrafts[answer.questionId]?.earnedPoints ??
															String(answer.earnedPoints ?? 0)
														}
														onChange={(event) =>
															setEssayDrafts((prev) => ({
																...prev,
																[answer.questionId]: {
																	earnedPoints: event.target.value,
																	graderNotes:
																		prev[answer.questionId]?.graderNotes ??
																		answer.graderNotes ??
																		"",
																},
															}))
														}
														className="mt-1 h-9"
													/>
												</label>
												<label className="text-xs font-medium">
													Catatan Guru (opsional)
													<Input
														value={
															essayDrafts[answer.questionId]?.graderNotes ??
															answer.graderNotes ??
															""
														}
														onChange={(event) =>
															setEssayDrafts((prev) => ({
																...prev,
																[answer.questionId]: {
																	earnedPoints:
																		prev[answer.questionId]?.earnedPoints ??
																		String(answer.earnedPoints ?? 0),
																	graderNotes: event.target.value,
																},
															}))
														}
														placeholder="Catatan penilaian esai..."
														className="mt-1 h-9"
													/>
												</label>
											</div>
										</div>
									) : (
										renderOptionSummary(answer)
									)}
								</div>
							))}

							{essayAnswers.length > 0 && (
								<label className="block text-xs font-medium">
									Feedback Umum (opsional)
									<Input
										value={feedback}
										onChange={(event) => setFeedbackDraft(event.target.value)}
										placeholder="Catatan keseluruhan untuk siswa..."
										className="mt-1"
									/>
								</label>
							)}
						</div>
					) : null}

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setSelectedSubmission(null)}
						>
							Tutup
						</Button>
						{essayAnswers.length > 0 && (
							<Button
								type="button"
								disabled={gradeMutation.isPending}
								onClick={() => void handleSaveGrades()}
							>
								{gradeMutation.isPending
									? "Menyimpan..."
									: "Simpan Nilai & Sinkronkan ke Nilai Siswa"}
							</Button>
						)}
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</main>
	);
}
