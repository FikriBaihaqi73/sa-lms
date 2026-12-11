// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../api/modules";
import type { LearningModule, ModuleContent } from "../types";
import { ModuleChapterPage } from "./ModuleChapterPage";

const mockNavigate = vi.fn();
const mockBlocker: { status: "idle" | "blocked"; reset: ReturnType<typeof vi.fn>; proceed: ReturnType<typeof vi.fn> } = {
	status: "idle", reset: vi.fn(), proceed: vi.fn(),
};
vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => mockNavigate,
	useBlocker: () => mockBlocker,
	Link: ({ children, className, "aria-label": ariaLabel }: { children: ReactNode; className?: string; "aria-label"?: string }) => <a href="#" aria-label={ariaLabel} className={className}>{children}</a>,
}));
vi.mock("../api/modules", () => ({
	getModules: vi.fn(), getModuleById: vi.fn(), createModule: vi.fn(), updateModule: vi.fn(), deleteModule: vi.fn(),
	getModuleContents: vi.fn(), createModuleContent: vi.fn(), updateModuleContent: vi.fn(), deleteModuleContent: vi.fn(), getClassSubjectOptions: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const chapter: ModuleContent = {
	id: "chapter-1", moduleId: "book-1", title: "Bab Pertama", contentType: "custom label", content: "<p>Isi <strong>aman</strong></p><script>alert(1)</script>", fileId: null, sortOrder: 1,
};
const book: LearningModule = {
	id: "book-1", title: "Buku IPA", class_subject_id: "cs-1", description: null, display_order: 1, is_published: true, is_locked: false,
	moduleContents: [chapter],
};

function renderPage(chapterId = "chapter-1", data = book, initialEdit = false) {
	vi.mocked(api.getModuleById).mockResolvedValue(data);
	const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	return render(<QueryClientProvider client={client}><ModuleChapterPage moduleId="book-1" chapterId={chapterId} initialEdit={initialEdit} /></QueryClientProvider>);
}

describe("ModuleChapterPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockBlocker.status = "idle";
		vi.mocked(api.createModuleContent).mockResolvedValue({ ...chapter, id: "chapter-created", title: "Bab Baru" });
		vi.mocked(api.updateModuleContent).mockResolvedValue(chapter);
		vi.mocked(api.deleteModuleContent).mockResolvedValue({ success: true, id: chapter.id });
	});
	afterEach(() => { cleanup(); });

	it("loads a chapter by resolving it inside the URL book and sanitizes its HTML", async () => {
		const { container } = renderPage();
		expect(await screen.findByRole("heading", { name: "Bab Pertama" })).toBeTruthy();
		expect(screen.getByText(/custom label/)).toBeTruthy();
		expect(screen.getByText("aman")).toBeTruthy();
		expect(container.querySelector("script")).toBeNull();
		expect(container.querySelector(".overflow-x-auto")).toBeNull();
	});

	it("shows not found for a chapter outside the URL book or a deleted chapter", async () => {
		const { unmount } = renderPage("foreign-chapter");
		expect(await screen.findByRole("heading", { name: "Bab tidak ditemukan" })).toBeTruthy();
		unmount();
		renderPage("chapter-1", { ...book, moduleContents: [] });
		expect(await screen.findByRole("heading", { name: "Bab tidak ditemukan" })).toBeTruthy();
	});

	it("creates a new chapter in its own route and navigates to the saved chapter", async () => {
		renderPage("new");
		fireEvent.change(await screen.findByLabelText("Judul bab"), { target: { value: "Bab Baru" } });
		fireEvent.change(screen.getByLabelText("Tipe konten"), { target: { value: "  Worksheet  " } });
		fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
		await waitFor(() => expect(api.createModuleContent).toHaveBeenCalledWith(expect.objectContaining({ title: "Bab Baru", contentType: "Worksheet", moduleId: "book-1", sortOrder: 2 })));
		await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith(expect.objectContaining({ params: { moduleId: "book-1", chapterId: "chapter-created" }, replace: true })));
	});

	it("edits and deletes an existing chapter", async () => {
		renderPage();
		fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
		fireEvent.change(screen.getByLabelText("Judul bab"), { target: { value: "Bab Diubah" } });
		fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
		await waitFor(() => expect(api.updateModuleContent).toHaveBeenCalledWith("chapter-1", expect.objectContaining({ title: "Bab Diubah" })));
		fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
		fireEvent.click(screen.getByRole("button", { name: "Ya, Hapus" }));
		await waitFor(() => expect(api.deleteModuleContent).toHaveBeenCalledWith("chapter-1"));
	});

	it("shows the unsaved card for Batal and offers to keep editing or discard", async () => {
		renderPage();
		fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
		fireEvent.change(screen.getByLabelText("Judul bab"), { target: { value: "Bab Berubah" } });
		fireEvent.click(screen.getByRole("button", { name: "Batal" }));
		expect(await screen.findByRole("heading", { name: "Perubahan belum disimpan" })).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Lanjut mengedit" }));
		expect(screen.queryByRole("heading", { name: "Perubahan belum disimpan" })).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: "Batal" }));
		fireEvent.click(screen.getByRole("button", { name: "Buang perubahan" }));
		expect(screen.getByRole("heading", { name: "Bab Pertama" })).toBeTruthy();
		expect(screen.queryByLabelText("Judul bab")).toBeNull();
	});

	it("uses the same confirmation card for blocked router navigation", async () => {
		const { rerender } = renderPage();
		await screen.findByRole("heading", { name: "Bab Pertama" });
		mockBlocker.status = "blocked";
		rerender(<QueryClientProvider client={new QueryClient()}><ModuleChapterPage moduleId="book-1" chapterId="chapter-1" /></QueryClientProvider>);
		fireEvent.click(await screen.findByRole("button", { name: "Lanjut mengedit" }));
		expect(mockBlocker.reset).toHaveBeenCalled();
	});

	it("validates the required, trimmed 50-character type label", async () => {
		renderPage("new");
		fireEvent.change(await screen.findByLabelText("Judul bab"), { target: { value: "Bab Baru" } });
		fireEvent.change(screen.getByLabelText("Tipe konten"), { target: { value: "   " } });
		fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
		expect(await screen.findByText("Tipe konten wajib diisi")).toBeTruthy();
		expect(api.createModuleContent).not.toHaveBeenCalled();
		fireEvent.change(screen.getByLabelText("Tipe konten"), { target: { value: "x".repeat(51) } });
		fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
		expect(await screen.findByText("Tipe konten maksimal 50 karakter")).toBeTruthy();
	});
});
