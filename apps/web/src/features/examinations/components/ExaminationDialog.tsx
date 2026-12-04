import { zodResolver } from "@hookform/resolvers/zod";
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

export function ExaminationDialog({
	open,
	item,
	academicYears = [],
	classes = [],
	classSubjects,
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
			isBulkMode: true,
			academicYearId: "all",
			classSubjectId: "",
			subjectId: "",
			title: "",
			description: "",
		},
	});

	const classSubjectField = register("classSubjectId");
	const subjectField = register("subjectId");
	const titleField = register("title");
	const descriptionField = register("description");

	const currentClassSubjectId = watch("classSubjectId");
	const currentSubjectId = watch("subjectId");
	const isBulkMode = !item && selectedClassId === "all";

	const activeAcademicYearIds = useMemo(
		() =>
			new Set(academicYears.filter((ay) => ay.is_active).map((ay) => ay.id)),
		[academicYears],
	);

	const filteredClasses = useMemo(() => {
		if (selectedAcademicYearId && selectedAcademicYearId !== "all") {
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

	const bulkSubjectOptions = useMemo(() => {
		const grouped = new Map<
			string,
			{ subjectId: string; subjectName: string; count: number }
		>();
		for (const cs of classSubjects) {
			if (selectedAcademicYearId && selectedAcademicYearId !== "all") {
				if (cs.academicYearId && cs.academicYearId !== selectedAcademicYearId) {
					continue;
				}
			} else if (activeAcademicYearIds.size > 0 && cs.academicYearId) {
				const matchesActive =
					activeAcademicYearIds.has(cs.academicYearId) ||
					Boolean(cs.isActiveAcademicYear);
				if (!matchesActive) continue;
			}
			if (!cs.subjectId) continue;
			const existing = grouped.get(cs.subjectId);
			if (existing) {
				existing.count += 1;
			} else {
				grouped.set(cs.subjectId, {
					subjectId: cs.subjectId,
					subjectName: cs.subjectName || cs.label,
					count: 1,
				});
			}
		}
		return Array.from(grouped.values()).sort((a, b) =>
			a.subjectName.localeCompare(b.subjectName),
		);
	}, [classSubjects, selectedAcademicYearId, activeAcademicYearIds]);

	const selectedBulkSubject = useMemo(
		() =>
			bulkSubjectOptions.find((opt) => opt.subjectId === currentSubjectId) ??
			null,
		[bulkSubjectOptions, currentSubjectId],
	);

	const filteredClassSubjects = useMemo(() => {
		if (!selectedClassId || selectedClassId === "all") return [];
		return classSubjects.filter((cs) => {
			if (selectedAcademicYearId && selectedAcademicYearId !== "all") {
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
		if (item) {
			const matchedSubject = item.classSubjectId
				? classSubjects.find((cs) => cs.id === item.classSubjectId)
				: undefined;
			const initialAcademicYearId =
				item.classSubject?.academic_year?.id ??
				matchedSubject?.academicYearId ??
				"";
			const initialClassId =
				item.classSubject?.class?.id ?? matchedSubject?.classId ?? "";

			setSelectedAcademicYearId(initialAcademicYearId);
			setSelectedClassId(initialClassId);

			reset({
				isBulkMode: false,
				academicYearId: initialAcademicYearId,
				classSubjectId: item.classSubjectId ?? "",
				subjectId: "",
				title: item.title ?? "",
				description: item.description ?? "",
			});
			return;
		}

		setSelectedAcademicYearId("all");
		setSelectedClassId("all");
		reset({
			isBulkMode: true,
			academicYearId: "all",
			classSubjectId: "",
			subjectId: "",
			title: "",
			description: "",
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
		setValue("academicYearId", nextAcademicYearId, { shouldValidate: false });
		if (!item) {
			setSelectedClassId("all");
			setValue("isBulkMode", true, { shouldValidate: false });
		} else {
			setSelectedClassId("");
			setValue("isBulkMode", false, { shouldValidate: false });
		}
		setValue("classSubjectId", "", { shouldValidate: false });
		setValue("subjectId", "", { shouldValidate: false });
		onFieldChange();
	};

	const handleClassChange = (nextClassId: string) => {
		setSelectedClassId(nextClassId);
		onFieldChange();
		if (!item && nextClassId === "all") {
			setValue("isBulkMode", true, { shouldValidate: false });
			setValue("classSubjectId", "", { shouldValidate: false });
			return;
		}
		setValue("isBulkMode", false, { shouldValidate: false });
		setValue("subjectId", "", { shouldValidate: false });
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
									<option value={item ? "" : "all"}>
										Semua Tahun Ajaran Aktif
									</option>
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
									<option value={item ? "" : "all"}>Semua Kelas</option>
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
								htmlFor={isBulkMode ? "modal_subject" : "modal_class_subject"}
								className="block font-medium"
							>
								Mata Pelajaran <span className="text-rose-500">*</span>
							</label>
							{isBulkMode ? (
								<>
									<Select
										id="modal_subject"
										className={controlSelectClass}
										{...subjectField}
										onChange={(event) => {
											subjectField.onChange(event);
											onFieldChange();
										}}
									>
										<option value="">Pilih mata pelajaran</option>
										{bulkSubjectOptions.map((option) => (
											<option key={option.subjectId} value={option.subjectId}>
												{option.subjectName} (tersedia di {option.count} kelas)
											</option>
										))}
									</Select>
									{errors.subjectId && (
										<span className="text-xs text-rose-500">
											{errors.subjectId.message}
										</span>
									)}
									{selectedBulkSubject && (
										<p
											role="note"
											className="mt-1.5 rounded-lg border border-blue-200 bg-blue-50/80 px-3 py-2 text-xs text-blue-700 dark:border-blue-500/30 dark:bg-blue-950/35 dark:text-blue-300"
										>
											Ujian ini akan otomatis dibuat untuk{" "}
											<strong>{selectedBulkSubject.count} kelas</strong> yang
											memiliki mata pelajaran{" "}
											<strong>{selectedBulkSubject.subjectName}</strong>.
										</p>
									)}
								</>
							) : (
								<>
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
								</>
							)}
						</div>

						<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
							<label htmlFor="modal_title" className="block font-medium">
								Judul Ujian <span className="text-rose-500">*</span>
							</label>
							<Input
								id="modal_title"
								placeholder="Contoh: UTS Web Developer Semester 1"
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

						<div className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
							<label htmlFor="modal_description" className="block font-medium">
								Deskripsi (Opsional)
							</label>
							<textarea
								id="modal_description"
								rows={3}
								placeholder="Tuliskan deskripsi singkat ujian (opsional)..."
								{...descriptionField}
								onChange={(event) => {
									descriptionField.onChange(event);
									onFieldChange();
								}}
								className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700/60 dark:bg-[#0c1322] dark:text-slate-200 dark:placeholder:text-slate-500"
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
