// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../api/modules";
import type { ClassSubjectOption, LearningModule } from "../types";
import { ModulesPage } from "./ModulesPage";

const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }));
vi.mock("../api/modules", () => ({
	getModules: vi.fn(), getModuleById: vi.fn(), createModule: vi.fn(), updateModule: vi.fn(), deleteModule: vi.fn(),
	getModuleContents: vi.fn(), createModuleContent: vi.fn(), updateModuleContent: vi.fn(), deleteModuleContent: vi.fn(), getClassSubjectOptions: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const options: ClassSubjectOption[] = [{ id: "cs-1", label: "Matematika - X-A", className: "X-A", subjectName: "Matematika" }];
const modules: LearningModule[] = [{
	id: "book-1", title: "Aljabar Dasar", class_subject_id: "cs-1", description: "Pengenalan aljabar", display_order: 1,
	is_published: true, is_locked: false,
	class_subject: { id: "cs-1", class: { id: "class-1", name: "X-A" }, subject: { id: "subject-1", name: "Matematika" } },
	moduleContents: [{ id: "chapter-1", moduleId: "book-1", title: "Variabel", contentType: "text", content: "Bab pertama", fileId: null, sortOrder: 1 }],
}];

function renderPage() {
	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	return render(<QueryClientProvider client={queryClient}><ModulesPage /></QueryClientProvider>);
}

describe("ModulesPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(api.getClassSubjectOptions).mockResolvedValue(options);
		vi.mocked(api.getModules).mockResolvedValue({ data: modules, meta: { totalData: 1, totalPages: 1, currentPage: 1, perPage: 10 } });
	});
	afterEach(() => { cleanup(); vi.restoreAllMocks(); });

	it("shows books as cards, class subject badges, and chapter statistics", async () => {
		renderPage();
		expect(await screen.findByRole("heading", { name: "Aljabar Dasar" }, { timeout: 5000 })).toBeTruthy();
		expect(screen.getByText("Matematika · X-A")).toBeTruthy();
		expect(screen.getByText("Total Bab")).toBeTruthy();
		expect(screen.queryByText("Total Halaman Bab")).toBeNull();
	});

	it("opens the book detail route", async () => {
		renderPage();
		fireEvent.click(await screen.findByRole("button", { name: /Buka buku/i }));
		expect(mockNavigate).toHaveBeenCalledWith({ to: "/modules/$moduleId", params: { moduleId: "book-1" } });
	});

	it("keeps publish, lock, edit, and delete actions available", async () => {
		vi.mocked(api.updateModule).mockResolvedValue(modules[0]!);
		vi.mocked(api.deleteModule).mockResolvedValue({ success: true, id: "book-1" });
		renderPage();
		fireEvent.click(await screen.findByRole("button", { name: "Tarik ke Draf" }));
		fireEvent.click(screen.getByRole("button", { name: "Kunci Buku" }));
		await waitFor(() => expect(api.updateModule).toHaveBeenCalledTimes(2));
		fireEvent.click(screen.getByRole("button", { name: "Edit" }));
		expect(screen.getByRole("heading", { name: "Ubah Buku" })).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Tutup dialog buku" }));
		fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
		fireEvent.click(screen.getByRole("button", { name: "Ya, Hapus" }));
		await waitFor(() => expect(api.deleteModule).toHaveBeenCalledWith("book-1"));
	});

	it("keeps search and filters usable", async () => {
		renderPage();
		fireEvent.change(await screen.findByLabelText("Cari buku"), { target: { value: "Aljabar" } });
		fireEvent.change(screen.getByLabelText("Filter Status Publikasi"), { target: { value: "true" } });
		fireEvent.click(screen.getByRole("button", { name: /reset/i }));
		expect((screen.getByLabelText("Cari buku") as HTMLInputElement).value).toBe("");
	});

	it("shows the empty book state", async () => {
		vi.mocked(api.getModules).mockResolvedValue({ data: [], meta: { totalData: 0, totalPages: 1, currentPage: 1, perPage: 10 } });
		renderPage();
		expect(await screen.findByText("Belum ada buku")).toBeTruthy();
	});

	it("shows a load error", async () => {
		vi.mocked(api.getModules).mockRejectedValue(new Error("offline"));
		renderPage();
		expect(await screen.findByRole("alert")).toBeTruthy();
	});
});
