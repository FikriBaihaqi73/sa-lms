import { zodResolver } from "@hookform/resolvers/zod";
import type { MouseEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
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
import {
	type ExaminationFormValues,
	examinationFormSchema,
} from "../schemas/examinationSchema";
import type { Examination, ExaminationClassSubjectOption } from "../types";
import { splitExaminationDateTime } from "../utils/examination-date-time";

interface AcademicYearOption {
	id: string;
	academic_year: string;
	is_active: boolean;
}

interface ClassOption {
	id: string;
	name: string;
	academic_year_id?: string;
	academic_year?: { is_active?: boolean } | null;
}

interface ExaminationDialogProps {
	open: boolean;
	item?: Examination | null;
	academicYears?: AcademicYearOption[];
	classes?: ClassOption[];
	classSubjects: ExaminationClassSubjectOption[];
	assignmentTypes: { id: string; name: string }[];
	isSaving: boolean;
	fieldError: { field: string; message: string } | null;
	onFieldChange: () => void;
	onClose: () => void;
	onSave: (values: ExaminationFormValues) => Promise<void>;
}

const controlInputClass =
	"h-10 rounded-xl border-slate-200 bg-slate-50 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus-visible:ring-0 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200 dark:placeholder:text-slate-500";
const controlSelectClass =
	"h-10 rounded-xl border-slate-200 bg-slate-50 text-sm text-slate-800 focus:border-blue-500 focus-visible:ring-0 dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200";

function openNativePicker(event: MouseEvent<HTMLInputElement>) {
	try {
		event.currentTarget.showPicker?.();
	} catch {
		/* Browser may reject programmatic picker calls. */
	}
}

export function ExaminationDialog({
	open,
	item,
	academicYears = [],
	classes = [],
	classSubjects,
	assignmentTypes,
	isSaving,
	fieldError,
	onFieldChange,
	onClose,
	onSave,
}: ExaminationDialogProps) {
	const [selectedAcademicYearId, setSelectedAcademicYearId] = useState("");
	const [selectedClassId, setSelectedClassId] = useState("");

	const {
		register,
		handleSubmit,
		reset,
		setError,
		setValue,
		watch,
		formState: { errors },
	} = useForm<ExaminationFormValues>({
		resolver: zodResolver(examinationFormSchema),
		defaultValues: {
			classSubjectId: "",
			assignmentTypeId: "",
			title: "",
			description: "",
			examinationDate: "",
			examinationTime: "",
			duration: undefined,
			maximumScore: undefined,
		},
	});

	const classSubjectField = register("classSubjectId");
	const assignmentTypeField = register("assignmentTypeId");
	const titleField = register("title");
	const examinationDateField = register("examinationDate");
	const examinationTimeField = register("examinationTime");
	const durationField = register("duration", {
		setValueAs: (value: string) => (value === "" ? undefined : Number(value)),
	});
	const maximumScoreField = register("maximumScore", {
		setValueAs: (value: string) => (value === "" ? undefined : Number(value)),
	});
	const descriptionField = register("description");

	const currentClassSubjectId = watch("classSubjectId");

	const activeAcademicYearIds = useMemo(
		() =>
			new Set(academicYears.filter((ay) => ay.is_active).map((ay) => ay.id)),
		[academicYears],
	);

	const filteredClasses = useMemo(() => {
		if (selectedAcademicYearId) {
			return classes.filter(
				(cls) => cls.academic_year_id === selectedAcademicYearId,
			);
		}
		if (activeAcademicYearIds.size > 0) {
			return classes.filter(
				(cls) =>
					(cls.academic_year_id &&
						activeAcademicYearIds.has(cls.academic_year_id)) ||
					Boolean(cls.academic_year?.is_active),
			);
		}
		return classes;
	}, [classes, selectedAcademicYearId, activeAcademicYearIds]);

	const filteredClassSubjects = useMemo(() => {
		if (!selectedClassId) return [];
		return classSubjects.filter((cs) => {
			if (selectedAcademicYearId) {
				if (cs.academicYearId && cs.academicYearId !== selectedAcademicYearId) {
					return false;
				}
			} else if (activeAcademicYearIds.size > 0 && cs.academicYearId) {
				const matchesActive =
					activeAcademicYearIds.has(cs.academicYearId) ||
					Boolean(cs.isActiveAcademicYear);
				if (!matchesActive) return false;
			}
			return cs.classId === selectedClassId;
		});
	}, [
		classSubjects,
		selectedAcademicYearId,
		selectedClassId,
		activeAcademicYearIds,
	]);

	useEffect(() => {
		if (!open) return;
		const matchedSubject = item?.classSubjectId
			? classSubjects.find((cs) => cs.id === item.classSubjectId)
			: undefined;
		const initialAcademicYearId =
			item?.classSubject?.academic_year?.id ??
			matchedSubject?.academicYearId ??
			"";
		const initialClassId =
			item?.classSubject?.class?.id ?? matchedSubject?.classId ?? "";

		setSelectedAcademicYearId(initialAcademicYearId);
		setSelectedClassId(initialClassId);

		const dateTime = splitExaminationDateTime(item?.examinationDate);
		reset({
			classSubjectId: item?.classSubjectId ?? "",
			assignmentTypeId: item?.assignmentTypeId ?? "",
			title: item?.title ?? "",
			description: item?.description ?? "",
			examinationDate: dateTime.date,
			examinationTime: dateTime.time,
			duration: item?.duration ?? undefined,
			maximumScore: item?.maximumScore ?? undefined,
		});
	}, [open, item, classSubjects, reset]);

	useEffect(() => {
		if (fieldError?.field) {
			setError(fieldError.field as keyof ExaminationFormValues, {
				message: fieldError.message,
			});
		}
	}, [fieldError, setError]);

	const handleAcademicYearChange = (nextAcademicYearId: string) => {
		setSelectedAcademicYearId(nextAcademicYearId);
		setSelectedClassId("");
		setValue("classSubjectId", "", { shouldValidate: false });
		onFieldChange();
	};

	const handleClassChange = (nextClassId: string) => {
		setSelectedClassId(nextClassId);
		onFieldChange();
		if (!nextClassId) {
			setValue("classSubjectId", "", { shouldValidate: false });
			return;
		}
		if (currentClassSubjectId) {
			const currentItem = classSubjects.find(
				(cs) => cs.id === currentClassSubjectId,
			);
			if (currentItem && currentItem.classId !== nextClassId) {
				setValue("classSubjectId", "", { shouldValidate: false });
			}
		}
	};

	return (
		<Dialog open={open} onOpenChange={(value) => !value && onClose()}>
			<DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden border-slate-200 bg-white p-0 text-slate-900 dark:border-slate-800/80 dark:bg-[#111927] dark:text-slate-100 sm:max-w-lg">
				<DialogHeader className="shrink-0 border-b border-slate-200 px-6 py-4 dark:border-slate-800/80">
					<DialogTitle className="text-slate-900 dark:text-white">
						{item ? "Ubah Ujian" : "Tambah Ujian"}
					</DialogTitle>
					<DialogDescription className="text-slate-500 dark:text-slate-400">
						Kelola informasi ujian untuk mata pelajaran kelas.
					</DialogDescription>
				</DialogHeader>
				<form
					className="flex min-h-0 flex-1 flex-col"
					onSubmit={handleSubmit(onSave)}
				>
					<div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
						<div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-[#0b1120]/60 sm:grid-cols-2">
							<div className="space-y-1">
								<label
									htmlFor="modal_academic_year"
									className="block text-xs font-medium text-slate-600 dark:text-slate-300"
								>
									Tahun Ajaran
								</label>
								<Select
									id="modal_academic_year"
									aria-label="Filter Tahun Ajaran Modal"
									value={selectedAcademicYearId}
									onChange={(event) =>
										handleAcademicYearChange(event.target.value)
									}
									className={`${controlSelectClass} text-xs`}
								>
									<option value="">Semua Tahun Ajaran Aktif</option>
									{academicYears.map((ay) => (
										<option key={ay.id} value={ay.id}>
											{ay.academic_year}
											{ay.is_active ? " (Aktif)" : ""}
										</option>
									))}
								</Select>
							</div>

							<div className="space-y-1">
								<label
									htmlFor="modal_class"
									className="block text-xs font-medium text-slate-600 dark:text-slate-300"
								>
									Kelas
								</label>
								<Select
									id="modal_class"
									aria-label="Filter Kelas Modal"
									value={selectedClassId}
									onChange={(event) => handleClassChange(event.target.value)}
									className={`${controlSelectClass} text-xs`}
								>
									<option value="">Semua Kelas</option>
									{filteredClasses.map((cls) => (
										<option key={cls.id} value={cls.id}>
											{cls.name}
										</option>
									))}
								</Select>
							</div>
						</div>

						<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
							<label
								htmlFor="modal_class_subject"
								className="block font-medium"
							>
								Mata Pelajaran <span className="text-rose-500">*</span>
							</label>
							<Select
								id="modal_class_subject"
								disabled={!selectedClassId}
								className={controlSelectClass}
								{...classSubjectField}
								onChange={(event) => {
									classSubjectField.onChange(event);
									onFieldChange();
								}}
							>
								<option value="">
									{selectedClassId
										? "Pilih mata pelajaran"
										: "Pilih kelas terlebih dahulu"}
								</option>
								{filteredClassSubjects.map((option) => (
									<option key={option.id} value={option.id}>
										{option.subjectName || option.label}
									</option>
								))}
							</Select>
							{errors.classSubjectId && (
								<span className="text-xs text-rose-500">
									{errors.classSubjectId.message}
								</span>
							)}
						</div>

						<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
							<label
								htmlFor="modal_assignment_type"
								className="block font-medium"
							>
								Jenis Tugas (opsional)
							</label>
							<Select
								id="modal_assignment_type"
								className={controlSelectClass}
								{...assignmentTypeField}
								onChange={(event) => {
									assignmentTypeField.onChange(event);
									onFieldChange();
								}}
							>
								<option value="">Tanpa jenis tugas</option>
								{assignmentTypes.map((option) => (
									<option key={option.id} value={option.id}>
										{option.name}
									</option>
								))}
							</Select>
							{errors.assignmentTypeId && (
								<span className="text-xs text-rose-500">
									{errors.assignmentTypeId.message}
								</span>
							)}
						</div>

						<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
							<label htmlFor="modal_title" className="block font-medium">
								Judul Ujian
							</label>
							<Input
								id="modal_title"
								className={controlInputClass}
								{...titleField}
								onChange={(event) => {
									titleField.onChange(event);
									onFieldChange();
								}}
							/>
							{errors.title && (
								<span className="text-xs text-rose-500">
									{errors.title.message}
								</span>
							)}
						</div>

						<div className="grid gap-4 sm:grid-cols-2">
							<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
								<label htmlFor="modal_exam_date" className="block font-medium">
									Tanggal Pelaksanaan
								</label>
								<Input
									id="modal_exam_date"
									type="date"
									{...examinationDateField}
									onClick={openNativePicker}
									onChange={(event) => {
										examinationDateField.onChange(event);
										onFieldChange();
									}}
									className={`${controlInputClass} [color-scheme:light] dark:[color-scheme:dark]`}
								/>
								{errors.examinationDate && (
									<span className="text-xs text-rose-500">
										{errors.examinationDate.message}
									</span>
								)}
							</div>

							<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
								<label htmlFor="modal_exam_time" className="block font-medium">
									Jam Pelaksanaan
								</label>
								<Input
									id="modal_exam_time"
									type="time"
									{...examinationTimeField}
									onClick={openNativePicker}
									onChange={(event) => {
										examinationTimeField.onChange(event);
										onFieldChange();
									}}
									className={`${controlInputClass} [color-scheme:light] dark:[color-scheme:dark]`}
								/>
								{errors.examinationTime && (
									<span className="text-xs text-rose-500">
										{errors.examinationTime.message}
									</span>
								)}
							</div>

							<p className="text-xs text-slate-500 dark:text-slate-400 sm:col-span-2">
								Tanggal dan jam ini menentukan status Akan Datang atau Selesai.
							</p>
						</div>

						<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
							<label htmlFor="modal_duration" className="block font-medium">
								Durasi (menit)
							</label>
							<Input
								id="modal_duration"
								type="number"
								min="0"
								className={controlInputClass}
								{...durationField}
								onChange={(event) => {
									durationField.onChange(event);
									onFieldChange();
								}}
							/>
							{errors.duration && (
								<span className="text-xs text-rose-500">
									{errors.duration.message}
								</span>
							)}
						</div>

						<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
							<label htmlFor="modal_max_score" className="block font-medium">
								Nilai Maksimum
							</label>
							<Input
								id="modal_max_score"
								type="number"
								min="0"
								max="999.99"
								step="0.01"
								className={controlInputClass}
								{...maximumScoreField}
								onChange={(event) => {
									maximumScoreField.onChange(event);
									onFieldChange();
								}}
							/>
							{errors.maximumScore && (
								<span className="text-xs text-rose-500">
									{errors.maximumScore.message}
								</span>
							)}
						</div>

						<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
							<label htmlFor="modal_description" className="block font-medium">
								Deskripsi
							</label>
							<textarea
								id="modal_description"
								{...descriptionField}
								onChange={(event) => {
									descriptionField.onChange(event);
									onFieldChange();
								}}
								className="min-h-24 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200 dark:placeholder:text-slate-500"
							/>
						</div>
					</div>
					<DialogFooter className="shrink-0 border-t border-slate-200 bg-white px-6 py-4 dark:border-slate-800/80 dark:bg-[#111927]">
						<Button
							type="button"
							variant="outline"
							onClick={onClose}
							disabled={isSaving}
							className="rounded-xl border-slate-200 dark:border-slate-700/70 dark:bg-slate-800/60 dark:text-slate-200"
						>
							Batal
						</Button>
						<Button
							type="submit"
							disabled={isSaving}
							className="rounded-xl bg-blue-600 text-white hover:bg-blue-500"
						>
							{isSaving
								? "Menyimpan..."
								: item
									? "Simpan Perubahan"
									: "Tambah Ujian"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
