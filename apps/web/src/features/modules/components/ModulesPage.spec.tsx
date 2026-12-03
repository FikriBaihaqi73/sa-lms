// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../api/modules";
import type { ClassSubjectOption, LearningModule } from "../types";
import { ModulesPage } from "./ModulesPage";

const mockNavigate = vi.fn();

vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => mockNavigate,
}));

vi.mock("../api/modules", () => ({
	getModules: vi.fn(),
	getModuleById: vi.fn(),
	createModule: vi.fn(),
	updateModule: vi.fn(),
	deleteModule: vi.fn(),
	getModuleContents: vi.fn(),
	createModuleContent: vi.fn(),
	updateModuleContent: vi.fn(),
	deleteModuleContent: vi.fn(),
	getClassSubjectOptions: vi.fn(),
}));

vi.mock("sonner", () => ({
	toast: {
		success: vi.fn(),
		error: vi.fn(),
	},
}));

const mockClassSubjectOptions: ClassSubjectOption[] = [
	{
		id: "cs-1",
		label: "Matematika - X-A",
		className: "X-A",
		subjectName: "Matematika",
	},
	{
		id: "cs-2",
		label: "Fisika - X-B",
		className: "X-B",
		subjectName: "Fisika",
	},
];

const mockModules: LearningModule[] = [
	{
		id: "mod-1",
		title: "Modul 1: Aljabar Dasar",
		class_subject_id: "cs-1",
		description: "Pembahasan konsep dasar aljabar linear dan persamaan",
		display_order: 1,
		is_published: true,
		is_locked: false,
		created_at: "2026-11-01T08:00:00Z",
		updated_at: "2026-11-01T08:00:00Z",
		class_subject: {
			id: "cs-1",
			class: { id: "class-1", name: "X-A" },
			subject: { id: "sub-1", name: "Matematika" },
		},
		moduleContents: [
			{
				id: "mc-1",
				moduleId: "mod-1",
				fileId: null,
				title: "Pengenalan Variabel dan Koefisien",
				contentType: "text",
				content: "Penjelasan lengkap mengenai variabel...",
				sortOrder: 1,
				createdAt: "2026-11-01T09:00:00Z",
				updatedAt: "2026-11-01T09:00:00Z",
			},
		],
	},
	{
		id: "mod-2",
		title: "Modul 2: Persamaan Kuadrat",
		class_subject_id: "cs-1",
		description: "Lanjutan materi persamaan kuadrat dan grafik fungsi",
		display_order: 2,
		is_published: false,
		is_locked: true,
		created_at: "2026-11-02T08:00:00Z",
		updated_at: "2026-11-02T08:00:00Z",
		class_subject: {
			id: "cs-1",
			class: { id: "class-1", name: "X-A" },
			subject: { id: "sub-1", name: "Matematika" },
		},
		moduleContents: [],
	},
];

function renderModulesPage() {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
			},
		},
	});

	return render(
		<QueryClientProvider client={queryClient}>
			<ModulesPage />
		</QueryClientProvider>,
	);
}

async function expandDefaultSubjectGroup() {
	const groupTitle = await screen.findByText("Matematika • X-A");
	fireEvent.click(groupTitle);
	await waitFor(() => {
		expect(screen.getByText("Modul 1: Aljabar Dasar")).toBeTruthy();
	});
}

describe("ModulesPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(api.getClassSubjectOptions).mockResolvedValue(
			mockClassSubjectOptions,
		);
		vi.mocked(api.getModules).mockResolvedValue({
			data: mockModules,
			meta: {
				totalData: mockModules.length,
				totalPages: 1,
				currentPage: 1,
				perPage: 10,
			},
		});
	});

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	it("renders page title, statistics cards, and module cards", async () => {
		renderModulesPage();

		await expandDefaultSubjectGroup();

		// Check heading
		expect(
			screen.getByRole("heading", { name: "Modul & Konten Pembelajaran" }),
		).toBeTruthy();

		// Check stats cards
		expect(screen.getByText("Total Modul")).toBeTruthy();
		expect(screen.getByText("Modul Diterbitkan")).toBeTruthy();
		expect(screen.getByText("Modul Terkunci")).toBeTruthy();
		expect(screen.getByText("Total Halaman Bab")).toBeTruthy();

		// Check module titles
		expect(screen.getByText("Modul 1: Aljabar Dasar")).toBeTruthy();
		expect(screen.getByText("Modul 2: Persamaan Kuadrat")).toBeTruthy();

		// Expand the first module to see its contents
		const expandBtns = screen.getAllByLabelText("Buka detail modul");
		fireEvent.click(expandBtns[0] as HTMLElement);

		expect(screen.getByText("Pembaca Bab")).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));
		expect(screen.getByText("Pengenalan Variabel dan Koefisien")).toBeTruthy();
	});

	it("renders empty state when no modules exist", async () => {
		vi.mocked(api.getModules).mockResolvedValue({
			data: [],
			meta: {
				totalData: 0,
				totalPages: 1,
				currentPage: 1,
				perPage: 10,
			},
		});

		renderModulesPage();

		await waitFor(() => {
			expect(screen.getByText("Belum ada modul pembelajaran")).toBeTruthy();
		});
		expect(screen.getByText("Buat Modul Pertama")).toBeTruthy();
	});

	it("navigates to /modules/create when clicking Tambah Modul", async () => {
		renderModulesPage();

		await screen.findByText("Matematika • X-A");

		const addBtn = screen.getByRole("button", { name: /tambah modul/i });
		fireEvent.click(addBtn);

		expect(mockNavigate).toHaveBeenCalledWith({ to: "/modules/create" });
	});

	it("opens edit module dialog and saves changes", async () => {
		vi.mocked(api.updateModule).mockResolvedValue({
			...(mockModules[0] as LearningModule),
			title: "Modul 1: Aljabar Dasar (Revisi)",
		});

		renderModulesPage();

		await expandDefaultSubjectGroup();

		const editBtns = screen.getAllByTitle("Edit Modul");
		fireEvent.click(editBtns[0] as HTMLElement);

		expect(
			screen.getByRole("heading", { name: "Ubah Modul Pembelajaran" }),
		).toBeTruthy();

		const titleInput = screen.getByPlaceholderText(
			/contoh: modul 1: pengantar algoritma/i,
		);
		fireEvent.change(titleInput, {
			target: { value: "Modul 1: Aljabar Dasar (Revisi)" },
		});

		const saveBtn = screen.getByRole("button", { name: /simpan perubahan/i });
		fireEvent.click(saveBtn);

		await waitFor(() => {
			expect(api.updateModule).toHaveBeenCalledWith(
				"mod-1",
				expect.objectContaining({
					title: "Modul 1: Aljabar Dasar (Revisi)",
				}),
			);
		});
	});

	it("toggles module published status", async () => {
		vi.mocked(api.updateModule).mockResolvedValue({
			...(mockModules[0] as LearningModule),
			is_published: false,
		});

		renderModulesPage();

		await expandDefaultSubjectGroup();

		// mod-1 is published, button title is "Tarik ke Draf"
		const togglePublishBtn = screen.getByTitle("Tarik ke Draf");
		fireEvent.click(togglePublishBtn);

		await waitFor(() => {
			expect(api.updateModule).toHaveBeenCalledWith("mod-1", {
				is_published: false,
			});
		});
	});

	it("toggles module locked status", async () => {
		vi.mocked(api.updateModule).mockResolvedValue({
			...(mockModules[0] as LearningModule),
			is_locked: true,
		});

		renderModulesPage();

		await expandDefaultSubjectGroup();

		// mod-1 is unlocked, button title is "Kunci Modul"
		const lockBtn = screen.getByTitle("Kunci Modul");
		fireEvent.click(lockBtn);

		await waitFor(() => {
			expect(api.updateModule).toHaveBeenCalledWith("mod-1", {
				is_locked: true,
			});
		});
	});

	it("opens add content modal and adds new material to module", async () => {
		vi.mocked(api.createModuleContent).mockResolvedValue({
			id: "mc-new",
			moduleId: "mod-1",
			fileId: null,
			title: "Video Tutorial Aljabar",
			contentType: "video",
			content: "https://youtube.com/watch?v=sample",
			sortOrder: 2,
			createdAt: "2026-11-03T09:00:00Z",
			updatedAt: "2026-11-03T09:00:00Z",
		});

		renderModulesPage();

		await expandDefaultSubjectGroup();

		const addContentBtns = screen.getAllByTitle("Tambah Halaman");
		fireEvent.click(addContentBtns[0] as HTMLElement);

		expect(
			screen.getByRole("heading", { name: "Tambah Halaman Bab" }),
		).toBeTruthy();

		const titleInput = screen.getByPlaceholderText(
			/contoh: pengantar dan konsep dasar/i,
		);
		fireEvent.change(titleInput, {
			target: { value: "Video Tutorial Aljabar" },
		});
		expect(document.querySelector("#content-body .ql-editor")).toBeTruthy();

		const submitBtn = screen.getByRole("button", { name: /tambah halaman/i });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(api.createModuleContent).toHaveBeenCalledWith(
				expect.objectContaining({
					moduleId: "mod-1",
					title: "Video Tutorial Aljabar",
				}),
			);
		});
	});

	it("opens a book-like chapter reader and navigates between its pages", async () => {
		renderModulesPage();
		await expandDefaultSubjectGroup();

		const expandButton = screen.getAllByLabelText("Buka detail modul")[0];
		fireEvent.click(expandButton as HTMLElement);

		expect(screen.getByText("2 halaman dalam bab ini")).toBeTruthy();
		expect(screen.getByText("Pembahasan konsep dasar aljabar linear dan persamaan")).toBeTruthy();

		fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));
		expect(screen.getByRole("heading", { name: "Pengenalan Variabel dan Koefisien" })).toBeTruthy();
		expect(screen.getByText("Penjelasan lengkap mengenai variabel...")).toBeTruthy();
	});

	it("opens delete module dialog and confirms deletion", async () => {
		vi.mocked(api.deleteModule).mockResolvedValue({
			success: true,
			id: "mod-1",
		});

		renderModulesPage();

		await expandDefaultSubjectGroup();

		const deleteBtns = screen.getAllByTitle("Hapus Modul");
		fireEvent.click(deleteBtns[0] as HTMLElement);

		expect(
			screen.getByRole("heading", { name: "Hapus Modul Pembelajaran" }),
		).toBeTruthy();

		const confirmBtn = screen.getByRole("button", { name: "Ya, Hapus" });
		fireEvent.click(confirmBtn);

		await waitFor(() => {
			expect(api.deleteModule).toHaveBeenCalledWith("mod-1");
		});
	});

	it("opens delete content dialog and confirms deletion", async () => {
		vi.mocked(api.deleteModuleContent).mockResolvedValue({
			success: true,
			id: "mc-1",
		});

		renderModulesPage();

		await expandDefaultSubjectGroup();

		// Expand module to show content actions
		const expandBtns = screen.getAllByLabelText("Buka detail modul");
		fireEvent.click(expandBtns[0] as HTMLElement);

		fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));
		const deleteContentBtn = screen.getByRole("button", { name: "Hapus halaman" });
		fireEvent.click(deleteContentBtn);

		expect(
			screen.getByRole("heading", { name: "Hapus Halaman Bab" }),
		).toBeTruthy();

		const confirmBtn = screen.getByRole("button", { name: "Ya, Hapus" });
		fireEvent.click(confirmBtn);

		await waitFor(() => {
			expect(api.deleteModuleContent).toHaveBeenCalledWith("mc-1");
		});
	});

	it("handles filter changes and resets filters", async () => {
		renderModulesPage();

		await expandDefaultSubjectGroup();

		const searchInput = screen.getByLabelText("Cari modul") as HTMLInputElement;
		fireEvent.change(searchInput, { target: { value: "Aljabar" } });

		const statusFilter = screen.getByLabelText(
			"Filter Status Publikasi",
		) as HTMLSelectElement;
		fireEvent.change(statusFilter, { target: { value: "true" } });

		const resetBtn = screen.getByRole("button", { name: /reset/i });
		fireEvent.click(resetBtn);

		expect(searchInput.value).toBe("");
		expect(statusFilter.value).toBe("");
	});
});
