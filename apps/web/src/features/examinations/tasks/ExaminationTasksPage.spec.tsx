import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExaminationTasksPage } from "./ExaminationTasksPage";

const mockNavigate = vi.fn();
const mockToggleMutate = vi.fn().mockResolvedValue({});
const mockDeleteMutate = vi.fn().mockResolvedValue({});
const mockCreateMutate = vi.fn().mockResolvedValue({});
const mockUpdateMutate = vi.fn().mockResolvedValue({});
const mockOpenFile = vi.fn().mockResolvedValue(undefined);

vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => mockNavigate,
}));

vi.mock("./api", async (importOriginal) => {
	const actual = await importOriginal<typeof import("./api")>();
	return {
		...actual,
		openExaminationTaskFileApi: (...args: unknown[]) => mockOpenFile(...args),
	};
});

const mockUseExaminationTasks = vi.fn((...args: unknown[]) => {
	void args;
	return {
	data: {
		data: [
			{
				id: "task-1",
				examinationId: "exam-1",
				assignmentTypeId: "type-1",
				title: "Soal Praktik Web API",
				instructions: "Buat endpoint CRUD sesuai spesifikasi",
				fileId: "file-1",
				scheduledAt: "2026-12-10T10:00:00.000Z",
				dueDate: "2026-12-10T10:00:00.000Z",
				durationMinutes: 90,
				maximumScore: 100,
				isPublished: false,
				createdAt: "2026-12-01T00:00:00.000Z",
				updatedAt: "2026-12-01T00:00:00.000Z",
				assignmentType: { id: "type-1", name: "UTS" },
				file: {
					id: "file-1",
					originalName: "soal-praktik.pdf",
					fileName: "soal-praktik.pdf",
					filePath: "/uploads/soal-praktik.pdf",
					fileExtension: ".pdf",
					mimeType: "application/pdf",
					fileSize: 1024,
				},
			},
		],
		meta: { totalData: 1, totalPages: 1, currentPage: 1, perPage: 10 },
		stats: { total: 1, published: 0, draft: 1 },
	},
		isPending: false,
		isError: false,
		refetch: vi.fn(),
	};
});

vi.mock("@/features/assignment-types/hooks/useAssignmentTypes", () => ({
	useAssignmentTypes: () => ({
		data: [{ id: "type-1", name: "UTS" }],
	}),
}));

vi.mock("./hooks", () => ({
	useExaminationTaskAssignmentTypes: () => ({
		data: [{ id: "type-1", name: "UTS" }],
		isPending: false,
		isError: false,
		isSuccess: true,
		error: null,
		refetch: vi.fn(),
	}),
	useExaminationDetail: () => ({
		data: {
			id: "exam-1",
			title: "Ujian Akhir Semester",
			examinationDate: "2026-12-15T08:00:00.000Z",
			duration: 90,
			maximumScore: 100,
			classSubject: {
				id: "cs-1",
				class: { id: "cls-1", name: "X IPA 1" },
				subject: { id: "sub-1", name: "Web Developer" },
				academic_year: { id: "ay-1", academic_year: "2026/2027" },
			},
		},
	}),
	useExaminationTasks: (...args: unknown[]) => mockUseExaminationTasks(...args),
	useCreateExaminationTask: () => ({
		isPending: false,
		mutateAsync: mockCreateMutate,
	}),
	useUpdateExaminationTask: () => ({
		isPending: false,
		mutateAsync: mockUpdateMutate,
	}),
	useToggleExaminationTaskPublish: () => ({
		isPending: false,
		mutateAsync: mockToggleMutate,
	}),
	useDeleteExaminationTask: () => ({
		isPending: false,
		mutateAsync: mockDeleteMutate,
	}),
	useUploadExaminationTaskFile: () => ({
		isPending: false,
		mutateAsync: vi.fn(),
	}),
}));

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

describe("ExaminationTasksPage", () => {
	it("renders exam info, stats, task list, and navigates back", () => {
		const client = new QueryClient();
		render(
			<QueryClientProvider client={client}>
				<ExaminationTasksPage examinationId="exam-1" />
			</QueryClientProvider>,
		);

		expect(
			screen.getByRole("heading", { name: "Ujian Akhir Semester" }),
		).toBeTruthy();
		expect(screen.getByText("Soal Praktik Web API")).toBeTruthy();
		expect(screen.getByText("soal-praktik.pdf")).toBeTruthy();
		expect(screen.getAllByText("Draft").length).toBeGreaterThan(1);
		expect(screen.getByText(/Menampilkan/)).toBeTruthy();

		fireEvent.click(
			screen.getByRole("button", { name: /Kembali ke Daftar Ujian/i }),
		);
		expect(mockNavigate).toHaveBeenCalledWith({ to: "/examinations" });
	});

	it("toggles publish status directly from table switch and opens file via authenticated download", () => {
		const client = new QueryClient();
		render(
			<QueryClientProvider client={client}>
				<ExaminationTasksPage examinationId="exam-1" />
			</QueryClientProvider>,
		);

		const toggle = screen.getByLabelText(
			"Ubah status publikasi Soal Praktik Web API",
		);
		fireEvent.click(toggle);
		expect(mockToggleMutate).toHaveBeenCalledWith({
			taskId: "task-1",
			isPublished: true,
		});

		const fileButton = screen.getByRole("button", { name: "soal-praktik.pdf" });
		fireEvent.click(fileButton);
		expect(mockOpenFile).toHaveBeenCalledWith(
			expect.objectContaining({
				id: "file-1",
				originalName: "soal-praktik.pdf",
			}),
		);
	});

	it("combines filters, resets page state, and exposes the reset action", async () => {
		const client = new QueryClient();
		render(
			<QueryClientProvider client={client}>
				<ExaminationTasksPage examinationId="exam-1" />
			</QueryClientProvider>,
		);

		fireEvent.change(screen.getByLabelText("Pencarian Tugas"), {
			target: { value: "praktik" },
		});
		await waitFor(() =>
			expect(mockUseExaminationTasks).toHaveBeenLastCalledWith(
				"exam-1",
				expect.objectContaining({ search: "praktik", page: 1 }),
			),
		);
		fireEvent.change(screen.getByLabelText("Status Publikasi"), {
			target: { value: "true" },
		});
		fireEvent.change(screen.getByLabelText("Jenis Tugas"), {
			target: { value: "type-1" },
		});

		expect(mockUseExaminationTasks).toHaveBeenLastCalledWith(
			"exam-1",
			expect.objectContaining({
				search: "praktik",
				isPublished: "true",
				assignmentTypeId: "type-1",
				page: 1,
			}),
		);

		fireEvent.click(screen.getByRole("button", { name: "Reset Filter" }));
		expect(
			(screen.getByLabelText("Pencarian Tugas") as HTMLInputElement).value,
		).toBe("");
		expect(
			(screen.getByLabelText("Status Publikasi") as HTMLSelectElement).value,
		).toBe("");
		expect(
			(screen.getByLabelText("Jenis Tugas") as HTMLSelectElement).value,
		).toBe("");
	});
});
