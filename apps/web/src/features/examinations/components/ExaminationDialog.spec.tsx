import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ExaminationFormValues } from "../schemas/examinationSchema";
import type { Examination } from "../types";
import { ExaminationDialog } from "./ExaminationDialog";

const classSubjectId = "11111111-1111-4111-8111-111111111111";
const classSubjectId2 = "22222222-2222-4222-8222-222222222222";

afterEach(() => cleanup());

function renderDialog(
	onSave: (values: ExaminationFormValues) => Promise<void> = async () =>
		undefined,
	item: Examination | null = null,
) {
	render(
		<ExaminationDialog
			open
			item={item}
			academicYears={[
				{ id: "ay-1", academic_year: "2026/2027", is_active: true },
				{ id: "ay-2", academic_year: "2025/2026", is_active: false },
			]}
			classes={[
				{
					id: "cls-1",
					name: "Kelas 1",
					academic_year_id: "ay-1",
					academic_year: { is_active: true },
				},
				{
					id: "cls-2",
					name: "Kelas 2",
					academic_year_id: "ay-2",
					academic_year: { is_active: false },
				},
			]}
			classSubjects={[
				{
					id: classSubjectId,
					label: "Kelas 1 - Matematika (2026/2027)",
					classId: "cls-1",
					subjectId: "sub-1",
					subjectName: "Matematika",
					academicYearId: "ay-1",
					isActiveAcademicYear: true,
				},
				{
					id: classSubjectId2,
					label: "Kelas 2 - Fisika (2025/2026)",
					classId: "cls-2",
					subjectId: "sub-2",
					subjectName: "Fisika",
					academicYearId: "ay-2",
					isActiveAcademicYear: false,
				},
			]}
			assignmentTypes={[]}
			isSaving={false}
			fieldError={null}
			onFieldChange={vi.fn()}
			onClose={vi.fn()}
			onSave={onSave}
		/>,
	);
	return onSave;
}

describe("ExaminationDialog", () => {
	it("disables Mata Pelajaran until Kelas is chosen and shows only subject names", () => {
		renderDialog();
		const classSelect = screen.getByLabelText(
			"Filter Kelas Modal",
		) as HTMLSelectElement;
		const subjectSelect = screen.getByLabelText(
			/Mata Pelajaran/,
		) as HTMLSelectElement;

		expect(subjectSelect.disabled).toBe(true);
		expect(subjectSelect.options[0]?.text).toBe("Pilih kelas terlebih dahulu");

		fireEvent.change(classSelect, { target: { value: "cls-1" } });
		expect(subjectSelect.disabled).toBe(false);
		expect(Array.from(subjectSelect.options).map((o) => o.text)).toEqual([
			"Pilih mata pelajaran",
			"Matematika",
		]);
	});

	it("submits date and time parts without losing other fields", async () => {
		const onSave = vi.fn<(values: ExaminationFormValues) => Promise<void>>(() =>
			Promise.resolve(),
		);
		renderDialog(onSave);
		fireEvent.change(screen.getByLabelText("Filter Kelas Modal"), {
			target: { value: "cls-1" },
		});
		fireEvent.change(screen.getByLabelText(/Mata Pelajaran/), {
			target: { value: classSubjectId },
		});
		fireEvent.change(screen.getByLabelText("Judul Ujian"), {
			target: { value: "Ujian Tengah Semester" },
		});
		fireEvent.change(screen.getByLabelText("Tanggal Pelaksanaan"), {
			target: { value: "2026-12-01" },
		});
		fireEvent.change(screen.getByLabelText("Jam Pelaksanaan"), {
			target: { value: "08:30" },
		});
		fireEvent.change(screen.getByLabelText("Durasi (menit)"), {
			target: { value: "90" },
		});
		fireEvent.change(screen.getByLabelText("Nilai Maksimum"), {
			target: { value: "100" },
		});
		fireEvent.submit(
			screen
				.getByRole("button", { name: "Tambah Ujian" })
				.closest("form") as HTMLFormElement,
		);
		await waitFor(() => expect(onSave).toHaveBeenCalled());
		expect(onSave.mock.calls[0]?.[0]).toEqual(
			expect.objectContaining({
				examinationDate: "2026-12-01",
				examinationTime: "08:30",
				duration: 90,
				maximumScore: 100,
			}),
		);
	});

	it("shows a specific error when only the date is filled", async () => {
		const onSave = vi.fn<(values: ExaminationFormValues) => Promise<void>>(() =>
			Promise.resolve(),
		);
		renderDialog(onSave);
		fireEvent.change(screen.getByLabelText("Filter Kelas Modal"), {
			target: { value: "cls-1" },
		});
		fireEvent.change(screen.getByLabelText(/Mata Pelajaran/), {
			target: { value: classSubjectId },
		});
		fireEvent.change(screen.getByLabelText("Judul Ujian"), {
			target: { value: "Ujian" },
		});
		fireEvent.change(screen.getByLabelText("Tanggal Pelaksanaan"), {
			target: { value: "2026-12-01" },
		});
		fireEvent.submit(
			screen
				.getByRole("button", { name: "Tambah Ujian" })
				.closest("form") as HTMLFormElement,
		);
		expect(
			await screen.findByText(
				"Jam pelaksanaan wajib diisi jika tanggal dipilih.",
			),
		).toBeTruthy();
		expect(onSave).not.toHaveBeenCalled();
	});

	it("filters classes and class subjects hierarchically and clears mismatched selection", () => {
		renderDialog();
		const yearSelect = screen.getByLabelText(
			"Filter Tahun Ajaran Modal",
		) as HTMLSelectElement;
		const classSelect = screen.getByLabelText(
			"Filter Kelas Modal",
		) as HTMLSelectElement;
		const subjectSelect = screen.getByLabelText(
			/Mata Pelajaran/,
		) as HTMLSelectElement;

		fireEvent.change(classSelect, { target: { value: "cls-1" } });
		fireEvent.change(subjectSelect, { target: { value: classSubjectId } });
		expect(subjectSelect.value).toBe(classSubjectId);

		fireEvent.change(yearSelect, { target: { value: "ay-2" } });
		expect(classSelect.value).toBe("");
		expect(subjectSelect.value).toBe("");
		expect(subjectSelect.disabled).toBe(true);
		expect(Array.from(classSelect.options).map((o) => o.text)).toEqual([
			"Semua Kelas",
			"Kelas 2",
		]);

		fireEvent.change(classSelect, { target: { value: "cls-2" } });
		expect(subjectSelect.disabled).toBe(false);
		expect(Array.from(subjectSelect.options).map((o) => o.text)).toEqual([
			"Pilih mata pelajaran",
			"Fisika",
		]);
	});

	it("loads an existing ISO date and class/subject into edit mode", () => {
		renderDialog(
			vi.fn(async () => undefined),
			{
				id: "exam-1",
				classSubjectId,
				assignmentTypeId: null,
				title: "Ujian",
				description: null,
				examinationDate: "2026-11-30T17:00:00.000Z",
				duration: null,
				maximumScore: null,
				classSubject: null,
				assignmentType: null,
			},
		);
		const dateInput = screen.getByLabelText(
			"Tanggal Pelaksanaan",
		) as HTMLInputElement;
		const timeInput = screen.getByLabelText(
			"Jam Pelaksanaan",
		) as HTMLInputElement;
		const classSelect = screen.getByLabelText(
			"Filter Kelas Modal",
		) as HTMLSelectElement;
		const subjectSelect = screen.getByLabelText(
			/Mata Pelajaran/,
		) as HTMLSelectElement;
		expect(
			new Date(`${dateInput.value}T${timeInput.value}`).toISOString(),
		).toBe("2026-11-30T17:00:00.000Z");
		expect(classSelect.value).toBe("cls-1");
		expect(subjectSelect.disabled).toBe(false);
		expect(subjectSelect.value).toBe(classSubjectId);
	});
});
