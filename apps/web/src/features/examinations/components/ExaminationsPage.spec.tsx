import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Examination } from "../types";
import { ExaminationsPage } from "./ExaminationsPage";

const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => mockNavigate,
}));

const mockUseExaminations = vi.fn().mockReturnValue({
	data: {
		data: [] as Examination[],
		meta: { totalData: 0, totalPages: 0, currentPage: 1, perPage: 10 },
	},
	isPending: false,
	isError: false,
});

vi.mock("../hooks/useExaminations", () => ({
	useExaminations: (...args: unknown[]) => mockUseExaminations(...args),
	useExaminationStats: () => ({
		data: { total: 5, upcoming: 2, completed: 3, withoutDate: 0 },
		isPending: false,
		isError: false,
	}),
	useCreateExamination: () => ({ isPending: false, mutateAsync: vi.fn() }),
	useUpdateExamination: () => ({ isPending: false, mutateAsync: vi.fn() }),
	useDeleteExamination: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));

vi.mock("@/features/academic-years/hooks/useAcademicYears", () => ({
	useAcademicYears: () => ({
		data: [
			{
				id: "ay-active",
				academic_year: "2026/2027",
				is_active: true,
				institution_id: "inst-1",
			},
			{
				id: "ay-old",
				academic_year: "2025/2026",
				is_active: false,
				institution_id: "inst-1",
			},
		],
	}),
}));

vi.mock("@/features/classes/hooks/useClasses", () => ({
	useClasses: () => ({
		data: {
			data: [
				{
					id: "cls-1",
					name: "X IPA 1",
					academic_year_id: "ay-active",
					academic_year: {
						id: "ay-active",
						academic_year: "2026/2027",
						is_active: true,
					},
				},
				{
					id: "cls-2",
					name: "XI IPS 1",
					academic_year_id: "ay-old",
					academic_year: {
						id: "ay-old",
						academic_year: "2025/2026",
						is_active: false,
					},
				},
			],
		},
	}),
}));

vi.mock("@/features/class-subject/hooks/useClassSubjects", () => ({
	useClassSubjects: () => ({
		data: {
			data: [
				{
					id: "cs-1",
					class_id: "cls-1",
					subject_id: "sub-1",
					academic_year_id: "ay-active",
					class: { id: "cls-1", name: "X IPA 1" },
					subject: { id: "sub-1", name: "Matematika" },
					academic_year: {
						id: "ay-active",
						academic_year: "2026/2027",
						is_active: true,
						institution_id: "inst-1",
					},
				},
				{
					id: "cs-2",
					class_id: "cls-2",
					subject_id: "sub-2",
					academic_year_id: "ay-old",
					class: { id: "cls-2", name: "XI IPS 1" },
					subject: { id: "sub-2", name: "Sejarah" },
					academic_year: {
						id: "ay-old",
						academic_year: "2025/2026",
						is_active: false,
						institution_id: "inst-1",
					},
				},
			],
		},
	}),
}));

vi.mock("@/features/examination-types/hooks/useExaminationTypes", () => ({
	useExaminationTypeOptions: () => ({ data: [{ id: "type-1", name: "UTS" }] }),
}));

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

describe("ExaminationsPage", () => {
	it("shows ordered filters without numbering and default options", () => {
		const client = new QueryClient();
		render(
			<QueryClientProvider client={client}>
				<ExaminationsPage />
			</QueryClientProvider>,
		);
		expect(screen.getByRole("heading", { name: "Ujian" })).toBeTruthy();
		expect(screen.getByRole("button", { name: /Tambah Ujian/i })).toBeTruthy();
		expect(screen.getByText("Belum ada ujian")).toBeTruthy();
		expect(screen.getByLabelText("Pencarian")).toBeTruthy();

		const yearSelect = screen.getByLabelText(
			"Tahun Ajaran",
		) as HTMLSelectElement;
		const classSelect = screen.getByLabelText("Kelas") as HTMLSelectElement;
		const subjectSelect = screen.getByLabelText(
			"Mata Pelajaran",
		) as HTMLSelectElement;
		const typeSelect = screen.getByLabelText(
			"Jenis Ujian",
		) as HTMLSelectElement;
		const statusSelect = screen.getByLabelText("Status") as HTMLSelectElement;

		expect(yearSelect.value).toBe("");
		expect(yearSelect.options[0]?.text).toBe("Semua Tahun Ajaran Aktif");
		expect(classSelect.value).toBe("");
		expect(classSelect.options[0]?.text).toBe("Semua Kelas");
		expect(subjectSelect.value).toBe("");
		expect(subjectSelect.options[0]?.text).toBe("Semua Mata Pelajaran");
		// Subject dropdown displays only subject name without class/year
		expect(Array.from(subjectSelect.options).map((o) => o.text)).toEqual([
			"Semua Mata Pelajaran",
			"Matematika",
		]);
		expect(typeSelect.options[0]?.text).toBe("Semua Jenis Ujian");
		expect(Array.from(statusSelect.options).map((o) => o.text)).toEqual([
			"Semua Status",
			"Akan Datang",
			"Selesai",
		]);
	});

	it("filters by academic year, class, subject, status and resets cleanly", () => {
		const client = new QueryClient();
		render(
			<QueryClientProvider client={client}>
				<ExaminationsPage />
			</QueryClientProvider>,
		);

		const yearSelect = screen.getByLabelText(
			"Tahun Ajaran",
		) as HTMLSelectElement;
		const classSelect = screen.getByLabelText("Kelas") as HTMLSelectElement;
		const subjectSelect = screen.getByLabelText(
			"Mata Pelajaran",
		) as HTMLSelectElement;
		const statusSelect = screen.getByLabelText("Status") as HTMLSelectElement;

		fireEvent.change(screen.getByLabelText("Jenis Ujian"), {
			target: { value: "type-1" },
		});
		expect(mockUseExaminations).toHaveBeenLastCalledWith(
			expect.objectContaining({ examinationTypeId: "type-1", page: 1 }),
		);
		fireEvent.change(statusSelect, { target: { value: "upcoming" } });
		expect(mockUseExaminations).toHaveBeenLastCalledWith(
			expect.objectContaining({ status: "upcoming" }),
		);

		fireEvent.change(yearSelect, { target: { value: "ay-old" } });
		expect(classSelect.value).toBe("");
		expect(subjectSelect.value).toBe("");
		expect(Array.from(classSelect.options).map((o) => o.text)).toEqual([
			"Semua Kelas",
			"XI IPS 1",
		]);
		expect(Array.from(subjectSelect.options).map((o) => o.text)).toEqual([
			"Semua Mata Pelajaran",
			"Sejarah",
		]);

		fireEvent.click(screen.getByLabelText("Reset Filter"));
		expect(yearSelect.value).toBe("");
		expect(classSelect.value).toBe("");
		expect(subjectSelect.value).toBe("");
		expect(statusSelect.value).toBe("");
	});

	it("renders integrated pagination footer with range text and active page button", () => {
		mockUseExaminations.mockReturnValue({
			data: {
				data: [
					{
						id: "exam-1",
						classSubjectId: "cs-1",
						examinationTypeId: null,
						title: "UTS Matematika",
						description: null,
						examinationDate: "2026-12-10T08:00:00.000Z",
						duration: 90,
						maximumScore: 100,
						classSubject: {
							id: "cs-1",
							class: { id: "cls-1", name: "X IPA 1" },
							subject: { id: "sub-1", name: "Matematika" },
							academic_year: { id: "ay-active", academic_year: "2026/2027" },
						},
						examinationType: null,
						_count: { tasks: 2 },
					},
				],
				meta: { totalData: 15, totalPages: 2, currentPage: 1, perPage: 10 },
			},
			isPending: false,
			isError: false,
		});

		const client = new QueryClient();
		render(
			<QueryClientProvider client={client}>
				<ExaminationsPage />
			</QueryClientProvider>,
		);

		expect(screen.getByText(/Menampilkan/)).toBeTruthy();
		expect(screen.getByText("1–10")).toBeTruthy();
		expect(screen.getByText("15")).toBeTruthy();
		const activePageBtn = screen.getByRole("button", { name: "1" });
		expect(activePageBtn.getAttribute("aria-current")).toBe("page");
		expect(activePageBtn.className).toContain("bg-blue-600");
		expect(screen.getByRole("button", { name: "2" })).toBeTruthy();

		const manageTasksBtn = screen.getByRole("button", {
			name: /Kelola Tugas/i,
		});
		expect(manageTasksBtn.textContent).toContain("2");
		fireEvent.click(manageTasksBtn);
		expect(mockNavigate).toHaveBeenCalledWith({
			to: "/examinations/$examinationId/tasks",
			params: { examinationId: "exam-1" },
		});
	});
});
