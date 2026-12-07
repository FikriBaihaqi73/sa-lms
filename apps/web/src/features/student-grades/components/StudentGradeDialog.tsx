import { zodResolver } from "@hookform/resolvers/zod";
import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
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
import { resolveGradeFromScore } from "@/features/examination-scores/utils/grade-resolver";
import type { StandardGrade } from "@/features/grades/types";
import {
	type StudentGradeFormValues,
	studentGradeFormSchema,
} from "../schemas/studentGradeSchema";
import type { AutoCalculatedStudentBreakdown, StudentGrade } from "../types";

interface Option {
	id: string;
	label: string;
	classId?: string;
	academicYearId?: string;
}

interface Props {
	open: boolean;
	item?: StudentGrade | null;
	classSubjects: Option[];
	academicYears: Option[];
	students: Option[];
	selectedStudent?: Option;
	grades: StandardGrade[];
	gradesError?: string;
	isSaving: boolean;
	fieldError?: { field: string; message: string } | null;
	fieldErrors?: { field: string; message: string }[];
	isClassSubjectsLoading?: boolean;
	classSubjectsError?: string;
	onRetryClassSubjects?: () => void;
	isStudentsLoading?: boolean;
	studentsError?: string;
	onRetryStudents?: () => void;
	onClassSubjectChange?: (classSubjectId: string) => void;
	onAutoCalculate?: (params: {
		classSubjectId: string;
		academicYearId?: string;
		studentId: string;
	}) => Promise<AutoCalculatedStudentBreakdown | null>;
	isAutoCalculating?: boolean;
	onFieldChange: () => void;
	onClose: () => void;
	onSave: (values: StudentGradeFormValues) => Promise<void>;
}

type ScoreField =
	| "assignmentScore"
	| "quizScore"
	| "midExamScore"
	| "finalExamScore"
	| "finalScore";

const scoreFields: { name: ScoreField; label: string }[] = [
	{ name: "assignmentScore", label: "Tugas" },
	{ name: "quizScore", label: "Kuis" },
	{ name: "midExamScore", label: "UTS" },
	{ name: "finalExamScore", label: "UAS" },
	{ name: "finalScore", label: "Nilai Akhir" },
];

const defaults: StudentGradeFormValues = {
	studentId: "",
	classSubjectId: "",
	academicYearId: "",
	assignmentScore: undefined,
	quizScore: undefined,
	midExamScore: undefined,
	finalScore: undefined,
	finalExamScore: undefined,
	gradeId: null,
	remarks: "",
};

export function StudentGradeDialog({
	open,
	item,
	classSubjects,
	academicYears,
	students,
	selectedStudent,
	grades,
	gradesError,
	isSaving,
	fieldError,
	fieldErrors = [],
	isClassSubjectsLoading = false,
	classSubjectsError,
	onRetryClassSubjects,
	isStudentsLoading = false,
	studentsError,
	onRetryStudents,
	onClassSubjectChange,
	onAutoCalculate,
	isAutoCalculating = false,
	onFieldChange,
	onClose,
	onSave,
}: Props) {
	const {
		register,
		handleSubmit,
		reset,
		control,
		setError,
		setValue,
		formState: { errors },
	} = useForm<StudentGradeFormValues>({
		resolver: zodResolver(studentGradeFormSchema),
		defaultValues: defaults,
	});
	const [badInputs, setBadInputs] = useState<
		Partial<Record<ScoreField, boolean>>
	>({});
	const selectedClassSubjectId = useWatch({ control, name: "classSubjectId" });
	const selectedStudentId = useWatch({ control, name: "studentId" });
	const finalScore = useWatch({ control, name: "finalScore" });
	const selectedClassSubject = classSubjects.find(
		(option) => option.id === selectedClassSubjectId,
	);
	const suggestion = resolveGradeFromScore(finalScore, grades);

	useEffect(() => {
		if (!open) return;
		reset(
			item
				? {
						studentId: item.studentId,
						classSubjectId: item.classSubjectId,
						academicYearId: item.academicYearId,
						assignmentScore: item.assignmentScore ?? undefined,
						quizScore: item.quizScore ?? undefined,
						midExamScore: item.midExamScore ?? undefined,
						finalExamScore: item.finalExamScore ?? undefined,
						finalScore: item.finalScore ?? undefined,
						gradeId: item.gradeId,
						remarks: item.remarks,
					}
				: defaults,
		);
	}, [item, open, reset]);

	useEffect(() => {
		for (const error of [...fieldErrors, ...(fieldError ? [fieldError] : [])]) {
			if (error.field) {
				setError(error.field as keyof StudentGradeFormValues, {
					message: error.message,
				});
			}
		}
	}, [fieldError, fieldErrors, setError]);

	const registerScore = (name: ScoreField) =>
		register(name, {
			setValueAs: (value: string) => (value === "" ? null : Number(value)),
		});
	const renderScoreField = (name: ScoreField, label: string) => {
		const field = registerScore(name);
		const message = badInputs[name]
			? `${label} harus berupa angka yang valid.`
			: errors[name]?.message;
		return (
			<div key={name} className="space-y-1">
				<Label htmlFor={`student-grade-${name}`}>{label}</Label>
				<Input
					id={`student-grade-${name}`}
					type="number"
					min="0"
					max="100"
					step="0.01"
					{...field}
					onChange={(event) => {
						const hasInvalidNumber = event.currentTarget.validity.badInput;
						field.onChange(event);
						setBadInputs((current) => ({
							...current,
							[name]: hasInvalidNumber,
						}));
						onFieldChange();
					}}
				/>
				{message && <p className="text-xs text-red-500">{message}</p>}
			</div>
		);
	};
	const closeDialog = () => {
		setBadInputs({});
		onClose();
	};
	const submit = (values: StudentGradeFormValues) => {
		if (Object.values(badInputs).some(Boolean)) return;
		void onSave(values);
	};
	const canAutoCalculate =
		Boolean(onAutoCalculate && selectedClassSubjectId && selectedStudentId) &&
		!isAutoCalculating &&
		!isSaving;

	const handleAutoFill = async () => {
		if (!onAutoCalculate || !selectedClassSubjectId || !selectedStudentId) {
			return;
		}
		const result = await onAutoCalculate({
			classSubjectId: selectedClassSubjectId,
			academicYearId: selectedClassSubject?.academicYearId,
			studentId: selectedStudentId,
		});
		if (!result) return;
		setValue("assignmentScore", result.assignmentScore);
		setValue("quizScore", result.quizScore);
		setValue("midExamScore", result.midExamScore);
		setValue("finalExamScore", result.finalExamScore);
		setValue("finalScore", result.finalScore);
		setValue("gradeId", result.gradeId ?? null);
		setBadInputs({});
		onFieldChange();
	};
	const canSubmit =
		Boolean(selectedClassSubjectId && selectedStudentId) &&
		!Object.values(badInputs).some(Boolean) &&
		!isSaving;
	const classSubjectField = register("classSubjectId");
	const studentField = register("studentId");
	const academicYearField = register("academicYearId");
	const gradeField = register("gradeId");
	const remarksField = register("remarks", { onChange: onFieldChange });

	return (
		<Dialog open={open} onOpenChange={(value) => !value && closeDialog()}>
			<DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
				<DialogHeader className="shrink-0 px-6 pt-6">
					<DialogTitle>
						{item ? "Ubah Nilai Siswa" : "Tambah Nilai Siswa"}
					</DialogTitle>
					<DialogDescription>
						Kelola nilai akademik siswa. Nilai akhir diinput manual oleh admin.
					</DialogDescription>
				</DialogHeader>
				<form
					className="flex min-h-0 flex-1 flex-col"
					onSubmit={handleSubmit(submit)}
				>
					<div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
						<div className="space-y-4">
							<div>
								<Label htmlFor="student-grade-class-subject">
									Mata Pelajaran Kelas
								</Label>
								<Select
									id="student-grade-class-subject"
									{...classSubjectField}
									disabled={Boolean(item) || isClassSubjectsLoading}
									onChange={(event) => {
										classSubjectField.onChange(event);
										const option = classSubjects.find(
											(current) => current.id === event.target.value,
										);
										setValue("academicYearId", option?.academicYearId ?? "");
										setValue("studentId", "");
										onClassSubjectChange?.(event.target.value);
										onFieldChange();
									}}
								>
									<option value="">
										{isClassSubjectsLoading
											? "Memuat mata pelajaran kelas..."
											: "Pilih mata pelajaran kelas"}
									</option>
									{classSubjects.map((option) => (
										<option key={option.id} value={option.id}>
											{option.label}
										</option>
									))}
								</Select>
								{classSubjectsError && (
									<p className="mt-1 text-xs text-red-500">
										{classSubjectsError}{" "}
										{onRetryClassSubjects && (
											<button
												type="button"
												className="underline"
												onClick={onRetryClassSubjects}
											>
												Coba lagi
											</button>
										)}
									</p>
								)}
								{!isClassSubjectsLoading &&
									!classSubjectsError &&
									classSubjects.length === 0 && (
										<p className="mt-1 text-xs text-slate-500">
											Belum ada mata pelajaran kelas. Tambahkan dulu di halaman{" "}
											<a className="underline" href="/class-subjects">
												Mata Pelajaran Kelas
											</a>
											.
										</p>
									)}
								{errors.classSubjectId && (
									<p className="mt-1 text-xs text-red-500">
										{errors.classSubjectId.message}
									</p>
								)}
							</div>

							<div>
								<Label htmlFor="student-grade-student">Siswa</Label>
								{item ? (
									<Input
										id="student-grade-student"
										value={
											selectedStudent?.label ??
											`${item.student.profile?.fullName ?? "-"} (${item.student.studentNumber})`
										}
										disabled
									/>
								) : (
									<Select
										id="student-grade-student"
										{...studentField}
										disabled={!selectedClassSubject || isStudentsLoading}
										onChange={(event) => {
											studentField.onChange(event);
											onFieldChange();
										}}
									>
										<option value="">
											{selectedClassSubject
												? "Pilih siswa"
												: "Pilih mata pelajaran kelas terlebih dahulu"}
										</option>
										{students.map((option) => (
											<option key={option.id} value={option.id}>
												{option.label}
											</option>
										))}
									</Select>
								)}
								{!item && isStudentsLoading && (
									<p className="mt-1 text-xs text-slate-500">Memuat siswa...</p>
								)}
								{!item && studentsError && (
									<p className="mt-1 text-xs text-red-500">
										{studentsError}{" "}
										{onRetryStudents && (
											<button
												type="button"
												className="underline"
												onClick={onRetryStudents}
											>
												Coba lagi
											</button>
										)}
									</p>
								)}
								{!item &&
									!isStudentsLoading &&
									!studentsError &&
									selectedClassSubject &&
									students.length === 0 && (
										<p className="mt-1 text-xs text-slate-500">
											Belum ada siswa terdaftar di kelas ini. Tambahkan melalui
											halaman{" "}
											<a className="underline" href="/class-students">
												Kelas Siswa
											</a>
											.
										</p>
									)}
								{errors.studentId && (
									<p className="mt-1 text-xs text-red-500">
										{errors.studentId.message}
									</p>
								)}
							</div>

							<div>
								<Label htmlFor="student-grade-academic-year">
									Tahun Ajaran
								</Label>
								<Select
									id="student-grade-academic-year"
									{...academicYearField}
									disabled
								>
									<option value="">
										Pilih mata pelajaran kelas terlebih dahulu
									</option>
									{academicYears.map((option) => (
										<option key={option.id} value={option.id}>
											{option.label}
										</option>
									))}
								</Select>
								<p className="mt-1 text-xs text-slate-500">
									Mengikuti tahun ajaran mata pelajaran kelas.
								</p>
								{errors.academicYearId && (
									<p className="mt-1 text-xs text-red-500">
										{errors.academicYearId.message}
									</p>
								)}
							</div>
						</div>

						{onAutoCalculate && (
							<div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200/80 bg-blue-50/70 px-3 py-2 dark:border-blue-900/50 dark:bg-blue-950/30">
								<span className="text-xs text-slate-600 dark:text-slate-300">
									Hitung nilai otomatis dari tugas &amp; ujian siswa
								</span>
								<Button
									type="button"
									size="sm"
									variant="outline"
									disabled={!canAutoCalculate}
									onClick={() => void handleAutoFill()}
									className="h-7 gap-1.5 text-xs"
								>
									<Sparkles className="size-3.5 text-blue-600 dark:text-blue-400" />
									{isAutoCalculating ? "Menghitung..." : "Isi Otomatis"}
								</Button>
							</div>
						)}

						<div className="grid gap-4 sm:grid-cols-2">
							{scoreFields.map(({ name, label }) =>
								renderScoreField(name, label),
							)}
						</div>

						<div>
							<Label htmlFor="student-grade-grade">Huruf Mutu Opsional</Label>
							<Select
								id="student-grade-grade"
								{...gradeField}
								onChange={(event) => {
									gradeField.onChange(event);
									onFieldChange();
								}}
							>
								<option value="">Kosongkan</option>
								{grades.map((grade) => (
									<option key={grade.id} value={grade.id}>
										{grade.grade} ({grade.minimumScore ?? 0}-
										{grade.maximumScore ?? 100})
									</option>
								))}
							</Select>
							{gradesError && (
								<p className="mt-1 text-xs text-red-500">{gradesError}</p>
							)}
							{!gradesError && grades.length === 0 && (
								<p className="mt-1 text-xs text-slate-500">
									Standar penilaian belum diatur. Atur di halaman{" "}
									<a className="underline" href="/grades">
										Standar Penilaian
									</a>
									.
								</p>
							)}
							{suggestion.isMatched && (
								<p className="mt-1 text-xs text-slate-500">
									Saran berdasarkan nilai akhir: {suggestion.grade}
								</p>
							)}
						</div>

						<div>
							<Label htmlFor="student-grade-remarks">Catatan</Label>
							<textarea
								id="student-grade-remarks"
								{...remarksField}
								className="min-h-24 w-full rounded-md border bg-transparent p-2 text-sm"
							/>
						</div>
					</div>

					<DialogFooter className="shrink-0 border-t border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
						<Button
							type="button"
							variant="outline"
							onClick={closeDialog}
							disabled={isSaving}
						>
							Batal
						</Button>
						<Button type="submit" disabled={!canSubmit}>
							{isSaving ? "Menyimpan..." : item ? "Simpan Perubahan" : "Simpan"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
