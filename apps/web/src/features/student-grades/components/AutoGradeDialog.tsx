import { Calculator, CheckCircle2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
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
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type {
	AutoCalculateStudentGradeInput,
	AutoCalculateStudentGradeResult,
	AutoGradeWeights,
	StudentGradeClassSubjectOption,
	StudentGradeStudentOption,
} from "../types";
import { formatScore } from "../utils/formatScore";

interface AutoGradeDialogProps {
	open: boolean;
	classSubjects: StudentGradeClassSubjectOption[];
	students: StudentGradeStudentOption[];
	isStudentsLoading?: boolean;
	isProcessing: boolean;
	previewResult: AutoCalculateStudentGradeResult | null;
	errorMessage?: string | null;
	onClassSubjectsChange: (classSubjectIds: string[]) => void;
	onPreview: (input: AutoCalculateStudentGradeInput) => Promise<void>;
	onApply: (input: AutoCalculateStudentGradeInput) => Promise<void>;
	onClose: () => void;
}

const DEFAULT_WEIGHTS: AutoGradeWeights = {
	assignmentWeight: 20,
	quizWeight: 20,
	midExamWeight: 30,
	finalExamWeight: 30,
};

export function AutoGradeDialog({
	open,
	classSubjects,
	students,
	isStudentsLoading = false,
	isProcessing,
	previewResult,
	errorMessage,
	onClassSubjectsChange,
	onPreview,
	onApply,
	onClose,
}: AutoGradeDialogProps) {
	const [classSubjectIds, setClassSubjectIds] = useState<string[]>([]);
	const [studentId, setStudentId] = useState("");
	const [weights, setWeights] = useState<AutoGradeWeights>(DEFAULT_WEIGHTS);

	useEffect(() => {
		if (!open) return;
		setClassSubjectIds([]);
		setStudentId("");
		setWeights(DEFAULT_WEIGHTS);
	}, [open]);

	const totalWeight =
		weights.assignmentWeight +
		weights.quizWeight +
		weights.midExamWeight +
		weights.finalExamWeight;
	const isWeightValid = Math.abs(totalWeight - 100) < 0.01;
	const canSubmit =
		classSubjectIds.length > 0 && isWeightValid && !isProcessing;

	const toggleClassSubject = (id: string) => {
		const next = classSubjectIds.includes(id)
			? classSubjectIds.filter((item) => item !== id)
			: [...classSubjectIds, id];
		setClassSubjectIds(next);
		onClassSubjectsChange(next);
	};

	const toggleAllClassSubjects = () => {
		const allSelected =
			classSubjects.length > 0 &&
			classSubjectIds.length === classSubjects.length;
		const next = allSelected ? [] : classSubjects.map((option) => option.id);
		setClassSubjectIds(next);
		onClassSubjectsChange(next);
	};

	const buildPayload = (dryRun: boolean): AutoCalculateStudentGradeInput => ({
		classSubjectIds,
		...(classSubjectIds.length === 1
			? { classSubjectId: classSubjectIds[0] }
			: {}),
		...(studentId ? { studentId } : {}),
		dryRun,
		weights,
	});

	const updateWeight = (field: keyof AutoGradeWeights, raw: string) => {
		const parsed = Number(raw);
		setWeights((prev) => ({
			...prev,
			[field]: Number.isFinite(parsed) ? Math.min(100, Math.max(0, parsed)) : 0,
		}));
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen && !isProcessing) onClose();
			}}
		>
			<DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<Sparkles className="size-5 text-blue-600 dark:text-blue-400" />
						<span>Penilaian Otomatis Siswa</span>
					</DialogTitle>
					<DialogDescription>
						Pilih satu atau beberapa mata pelajaran kelas untuk menghitung nilai
						tugas, kuis, UTS, UAS, nilai akhir, dan huruf mutu secara otomatis
						bagi 1 siswa maupun seluruh siswa.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4">
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<div className="space-y-1.5">
							<div className="flex items-center justify-between gap-2">
								<Label>
									Mata Pelajaran Kelas ({classSubjectIds.length} dipilih)
								</Label>
								{classSubjects.length > 0 && (
									<button
										type="button"
										onClick={toggleAllClassSubjects}
										className="text-[11px] font-semibold text-blue-600 hover:underline dark:text-blue-400"
									>
										{classSubjectIds.length === classSubjects.length
											? "Hapus Semua"
											: "Pilih Semua"}
									</button>
								)}
							</div>
							<div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-950">
								{classSubjects.length === 0 ? (
									<p className="py-2 text-center text-xs text-slate-500">
										Belum ada mata pelajaran kelas.
									</p>
								) : (
									classSubjects.map((option) => {
										const checked = classSubjectIds.includes(option.id);
										return (
											<label
												key={option.id}
												className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-900"
											>
												<input
													type="checkbox"
													checked={checked}
													onChange={() => toggleClassSubject(option.id)}
													className="size-3.5 rounded border-slate-300 accent-blue-600"
												/>
												<span className="truncate text-slate-800 dark:text-slate-100">
													{option.label}
												</span>
											</label>
										);
									})
								)}
							</div>
						</div>

						<div>
							<Label htmlFor="auto-grade-student">
								Target Siswa (Opsional)
							</Label>
							<Select
								id="auto-grade-student"
								value={studentId}
								disabled={classSubjectIds.length === 0 || isStudentsLoading}
								onChange={(event) => setStudentId(event.target.value)}
							>
								<option value="">
									{isStudentsLoading
										? "Memuat daftar siswa..."
										: "Semua Siswa di Kelas"}
								</option>
								{students.map((student) => (
									<option key={student.id} value={student.id}>
										{student.label}
									</option>
								))}
							</Select>
							<p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
								Pilih 1 siswa untuk menghitung nilainya di semua pelajaran yang
								dicentang, atau biarkan kosong untuk semua siswa.
							</p>
						</div>
					</div>

					{/* Bobot Penilaian */}
					<div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
						<div className="mb-2.5 flex items-center justify-between">
							<span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
								Bobot Komponen Nilai (%)
							</span>
							<span
								className={`text-xs font-bold ${
									isWeightValid
										? "text-emerald-600 dark:text-emerald-400"
										: "text-rose-600 dark:text-rose-400"
								}`}
							>
								Total: {totalWeight}% {!isWeightValid && "(Harus 100%)"}
							</span>
						</div>
						<div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
							<div>
								<Label htmlFor="weight-assignment" className="text-[11px]">
									Tugas (%)
								</Label>
								<Input
									id="weight-assignment"
									type="number"
									min={0}
									max={100}
									value={weights.assignmentWeight}
									onChange={(e) =>
										updateWeight("assignmentWeight", e.target.value)
									}
								/>
							</div>
							<div>
								<Label htmlFor="weight-quiz" className="text-[11px]">
									Kuis (%)
								</Label>
								<Input
									id="weight-quiz"
									type="number"
									min={0}
									max={100}
									value={weights.quizWeight}
									onChange={(e) => updateWeight("quizWeight", e.target.value)}
								/>
							</div>
							<div>
								<Label htmlFor="weight-mid" className="text-[11px]">
									UTS (%)
								</Label>
								<Input
									id="weight-mid"
									type="number"
									min={0}
									max={100}
									value={weights.midExamWeight}
									onChange={(e) =>
										updateWeight("midExamWeight", e.target.value)
									}
								/>
							</div>
							<div>
								<Label htmlFor="weight-final" className="text-[11px]">
									UAS (%)
								</Label>
								<Input
									id="weight-final"
									type="number"
									min={0}
									max={100}
									value={weights.finalExamWeight}
									onChange={(e) =>
										updateWeight("finalExamWeight", e.target.value)
									}
								/>
							</div>
						</div>
					</div>

					{errorMessage && (
						<div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
							{errorMessage}
						</div>
					)}

					{/* Pratinjau Hasil Hitung Otomatis */}
					{previewResult && (
						<div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950">
							<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
								<span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
									<CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
									Pratinjau Perhitungan ({previewResult.processedCount} entri
									nilai)
								</span>
								<span className="text-slate-500 dark:text-slate-400">
									Tersedia: {previewResult.totalAvailableAssignments} tugas •{" "}
									{previewResult.totalAvailableExaminations} ujian
								</span>
							</div>

							{previewResult.items.length === 0 ? (
								<p className="py-4 text-center text-xs text-slate-500">
									Belum ada siswa terdaftar pada mata pelajaran kelas terpilih.
								</p>
							) : (
								<div className="max-h-56 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
									<table className="w-full text-left text-xs">
										<thead className="bg-slate-50 text-[11px] text-slate-500 dark:bg-slate-900 dark:text-slate-400">
											<tr>
												<th className="p-2">Siswa</th>
												<th className="p-2">Mata Pelajaran</th>
												<th className="p-2">Dikerjakan</th>
												<th className="p-2 text-right">Tugas</th>
												<th className="p-2 text-right">Kuis</th>
												<th className="p-2 text-right">UTS</th>
												<th className="p-2 text-right">UAS</th>
												<th className="p-2 text-right">Akhir</th>
												<th className="p-2 text-center">Mutu</th>
											</tr>
										</thead>
										<tbody className="divide-y divide-slate-100 dark:divide-slate-800">
											{previewResult.items.map((item) => (
												<tr
													key={`${item.classSubjectId ?? "cs"}-${item.studentId}`}
												>
													<td className="p-2">
														<p className="font-medium text-slate-900 dark:text-slate-100">
															{item.studentName}
														</p>
														<p className="text-[10px] text-slate-500">
															{item.studentNumber}
														</p>
													</td>
													<td className="p-2">
														<p className="font-medium text-slate-800 dark:text-slate-200">
															{item.subjectName ?? "-"}
														</p>
														<p className="text-[10px] text-slate-500">
															{item.className ?? "-"}
														</p>
													</td>
													<td className="p-2 text-[11px] text-slate-500">
														Tugas {item.completedAssignments}/
														{item.totalAssignments} • Ujian{" "}
														{item.completedExaminations}/
														{item.totalExaminations}
													</td>
													<td className="p-2 text-right tabular-nums">
														{formatScore(item.assignmentScore)}
													</td>
													<td className="p-2 text-right tabular-nums">
														{formatScore(item.quizScore)}
													</td>
													<td className="p-2 text-right tabular-nums">
														{formatScore(item.midExamScore)}
													</td>
													<td className="p-2 text-right tabular-nums">
														{formatScore(item.finalExamScore)}
													</td>
													<td className="p-2 text-right font-bold tabular-nums">
														{formatScore(item.finalScore)}
													</td>
													<td className="p-2 text-center font-semibold">
														{item.gradeLabel ?? "-"}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							)}
						</div>
					)}
				</div>

				<DialogFooter className="gap-2 sm:justify-between">
					<Button
						type="button"
						variant="outline"
						disabled={!canSubmit}
						onClick={() => void onPreview(buildPayload(true))}
					>
						<Calculator className="mr-1.5 size-3.5" />
						Pratinjau Hitung
					</Button>
					<div className="flex gap-2">
						<Button
							type="button"
							variant="outline"
							disabled={isProcessing}
							onClick={onClose}
						>
							Batal
						</Button>
						<Button
							type="button"
							disabled={!canSubmit}
							className="bg-blue-600 text-white hover:bg-blue-700"
							onClick={() => void onApply(buildPayload(false))}
						>
							<Sparkles className="mr-1.5 size-3.5" />
							{isProcessing ? "Memproses..." : "Hitung & Simpan Otomatis"}
						</Button>
					</div>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
