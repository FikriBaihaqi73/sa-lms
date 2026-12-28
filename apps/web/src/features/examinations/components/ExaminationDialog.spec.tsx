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

const typeId = "88888888-8888-4888-8888-888888888888";
const classSubjectId = "11111111-1111-4111-8111-111111111111";
const classSubjectId1b = "33333333-3333-4333-8333-333333333333";
const classSubjectId2 = "22222222-2222-4222-8222-222222222222";
const subjectMathId = "44444444-4444-4444-8444-444444444444";
const subjectPhysicsId = "55555555-5555-4555-8555-555555555555";
const ay1Id = "66666666-6666-4666-8666-666666666666";
const ay2Id = "77777777-7777-4777-8777-777777777777";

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
				{ id: ay1Id, academic_year: "2026/2027", is_active: true },
				{ id: ay2Id, academic_year: "2025/2026", is_active: false },
			]}
			classes={[
				{
					id: "cls-1",
					name: "Kelas 1A",
					academic_year_id: ay1Id,
					academic_year: { is_active: true },
				},
				{
					id: "cls-1b",
					name: "Kelas 1B",
					academic_year_id: ay1Id,
					academic_year: { is_active: true },
				},
				{
					id: "cls-2",
					name: "Kelas 2",
					academic_year_id: ay2Id,
					academic_year: { is_active: false },
				},
			]}
			classSubjects={[
				{
					id: classSubjectId,
					label: "Kelas 1A - Matematika (2026/2027)",
					classId: "cls-1",
					subjectId: subjectMathId,
					subjectName: "Matematika",
					academicYearId: ay1Id,
					isActiveAcademicYear: true,
				},
				{
					id: classSubjectId1b,
					label: "Kelas 1B - Matematika (2026/2027)",
					classId: "cls-1b",
					subjectId: subjectMathId,
					subjectName: "Matematika",
					academicYearId: ay1Id,
					isActiveAcademicYear: true,
				},
				{
					id: classSubjectId2,
					label: "Kelas 2 - Fisika (2025/2026)",
					classId: "cls-2",
					subjectId: subjectPhysicsId,
					subjectName: "Fisika",
					academicYearId: ay2Id,
					isActiveAcademicYear: false,
				},
			]}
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
	it("defaults to Semua Tahun Ajaran ('all') + Semua Kelas ('all') with active deduplicated Mata Pelajaran dropdown", () => {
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

		expect(yearSelect.value).toBe("all");
		expect(classSelect.value).toBe("all");
		expect(subjectSelect.disabled).toBe(false);
		expect(Array.from(subjectSelect.options).map((o) => o.text)).toEqual([
			"Pilih mata pelajaran",
			"Matematika (tersedia di 2 kelas)",
		]);
	});

	it("submits bulk payload for Semua Tahun Ajaran + Semua Kelas and shows bulk info note", async () => {
		const onSave = vi.fn<(values: ExaminationFormValues) => Promise<void>>(() =>
			Promise.resolve(),
		);
		renderDialog(onSave);

		fireEvent.change(screen.getByLabelText(/Mata Pelajaran/), {
			target: { value: subjectMathId },
		});

		expect(screen.queryByLabelText(/Jenis Ujian/)).toBeNull();
		expect(screen.getByRole("note").textContent).toContain(
			"Ujian ini akan otomatis dibuat untuk 2 kelas yang memiliki mata pelajaran Matematika.",
		);

		fireEvent.change(screen.getByLabelText(/Judul Ujian/), {
			target: { value: "UTS Matematika Massal" },
		});
		fireEvent.submit(
			screen
				.getByRole("button", { name: "Tambah Ujian" })
				.closest("form") as HTMLFormElement,
		);

		await waitFor(() => expect(onSave).toHaveBeenCalled());
		expect(onSave.mock.calls[0]?.[0]).not.toHaveProperty("examinationTypeId");
		expect(onSave.mock.calls[0]?.[0]).toEqual(
			expect.objectContaining({
				isBulkMode: true,
				academicYearId: "all",
				subjectId: subjectMathId,
				title: "UTS Matematika Massal",
			}),
		);
	});

	it("submits bulk payload for specific Tahun Ajaran + Semua Kelas", async () => {
		const onSave = vi.fn<(values: ExaminationFormValues) => Promise<void>>(() =>
			Promise.resolve(),
		);
		renderDialog(onSave);

		fireEvent.change(screen.getByLabelText("Filter Tahun Ajaran Modal"), {
			target: { value: ay2Id },
		});
		const classSelect = screen.getByLabelText(
			"Filter Kelas Modal",
		) as HTMLSelectElement;
		const subjectSelect = screen.getByLabelText(
			/Mata Pelajaran/,
		) as HTMLSelectElement;

		expect(classSelect.value).toBe("all");
		expect(Array.from(subjectSelect.options).map((o) => o.text)).toEqual([
			"Pilih mata pelajaran",
			"Fisika (tersedia di 1 kelas)",
		]);

		fireEvent.change(subjectSelect, { target: { value: subjectPhysicsId } });
		fireEvent.change(screen.getByLabelText(/Judul Ujian/), {
			target: { value: "UAS Fisika" },
		});
		fireEvent.submit(
			screen
				.getByRole("button", { name: "Tambah Ujian" })
				.closest("form") as HTMLFormElement,
		);

		await waitFor(() => expect(onSave).toHaveBeenCalled());
		expect(onSave.mock.calls[0]?.[0]).toEqual(
			expect.objectContaining({
				isBulkMode: true,
				academicYearId: ay2Id,
				subjectId: subjectPhysicsId,
				title: "UAS Fisika",
			}),
		);
	});

	it("submits single-class payload when specific Kelas is chosen", async () => {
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
		fireEvent.change(screen.getByLabelText(/Judul Ujian/), {
			target: { value: "UTS Kelas 1A" },
		});
		fireEvent.change(screen.getByLabelText(/Deskripsi/), {
			target: { value: "Wadah ujian semester 1" },
		});
		fireEvent.submit(
			screen
				.getByRole("button", { name: "Tambah Ujian" })
				.closest("form") as HTMLFormElement,
		);
		await waitFor(() => expect(onSave).toHaveBeenCalled());
		expect(onSave.mock.calls[0]?.[0]).toEqual(
			expect.objectContaining({
				isBulkMode: false,
				classSubjectId,
				title: "UTS Kelas 1A",
				description: "Wadah ujian semester 1",
			}),
		);
	});

	it("loads existing title, description, and class/subject into edit mode without sending a type", async () => {
		const onSave = vi
			.fn<(values: ExaminationFormValues) => Promise<void>>()
			.mockResolvedValue(undefined);
		renderDialog(onSave, {
			id: "exam-1",
			classSubjectId,
			examinationTypeId: typeId,
			title: "Ujian",
			description: "Catatan ujian",
			examinationDate: null,
			duration: null,
			maximumScore: null,
			classSubject: null,
			examinationType: null,
		});
		const classSelect = screen.getByLabelText(
			"Filter Kelas Modal",
		) as HTMLSelectElement;
		const subjectSelect = screen.getByLabelText(
			/Mata Pelajaran/,
		) as HTMLSelectElement;
		const titleInput = screen.getByLabelText(/Judul Ujian/) as HTMLInputElement;
		const descInput = screen.getByLabelText(/Deskripsi/) as HTMLTextAreaElement;

		expect(classSelect.value).toBe("cls-1");
		expect(subjectSelect.disabled).toBe(false);
		expect(subjectSelect.value).toBe(classSubjectId);
		expect(screen.queryByLabelText(/Jenis Ujian/)).toBeNull();
		expect(titleInput.value).toBe("Ujian");
		expect(descInput.value).toBe("Catatan ujian");
		fireEvent.change(titleInput, { target: { value: "Ujian revisi" } });
		fireEvent.submit(titleInput.form as HTMLFormElement);
		await waitFor(() => expect(onSave).toHaveBeenCalled());
		expect(onSave.mock.calls[0][0]).not.toHaveProperty("examinationTypeId");
		expect(onSave.mock.calls[0][0].title).toBe("Ujian revisi");
	});
});
