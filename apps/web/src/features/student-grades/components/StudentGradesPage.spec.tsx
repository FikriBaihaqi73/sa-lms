// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StudentGradesPage } from "./StudentGradesPage";

vi.mock("@/features/academic-years/hooks/useAcademicYears", () => ({
	useAcademicYears: () => ({ data: [] }),
}));

vi.mock("@/features/grades/hooks/useGrades", () => ({
	useGrades: () => ({ data: [], isError: false, error: null }),
}));

vi.mock("../hooks/useStudentGrades", () => ({
	useStudentGrades: () => ({
		data: {
			data: [],
			meta: { totalData: 0, totalPages: 0, currentPage: 1, perPage: 10 },
		},
		isPending: false,
		isError: false,
		error: null,
		refetch: vi.fn(),
	}),
	useStudentGradeStats: () => ({
		data: { total: 0, complete: 0, incomplete: 0, averageFinalScore: null },
		isPending: false,
		isError: false,
	}),
	useStudentGradeClassSubjects: () => ({
		data: [],
		isPending: false,
		isError: false,
		error: null,
		refetch: vi.fn(),
	}),
	useStudentGradeStudents: () => ({
		data: [],
		isPending: false,
		isError: false,
		error: null,
		refetch: vi.fn(),
	}),
	useCreateStudentGrade: () => ({ mutateAsync: vi.fn(), isPending: false }),
	useUpdateStudentGrade: () => ({ mutateAsync: vi.fn(), isPending: false }),
	useDeleteStudentGrade: () => ({ mutateAsync: vi.fn(), isPending: false }),
	useAutoCalculateStudentGrades: () => ({
		mutateAsync: vi.fn(),
		isPending: false,
	}),
}));

describe("StudentGradesPage", () => {
	afterEach(() => {
		cleanup();
	});

	it("renders simplified Nilai Siswa page without Tambah Nilai button", () => {
		const queryClient = new QueryClient();
		render(
			<QueryClientProvider client={queryClient}>
				<StudentGradesPage />
			</QueryClientProvider>,
		);

		expect(screen.getByText("Nilai Siswa")).toBeTruthy();
		expect(screen.queryByRole("button", { name: /Tambah Nilai/i })).toBeNull();
		expect(
			screen.getByText(
				/Nilai siswa akan terisi dan tersinkronisasi otomatis dari tugas, submission, dan ujian/i,
			),
		).toBeTruthy();
	});
});
