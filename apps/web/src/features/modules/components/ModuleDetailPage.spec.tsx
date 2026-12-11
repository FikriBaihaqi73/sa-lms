// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../api/modules";
import type { LearningModule } from "../types";
import { ModuleDetailPage } from "./ModuleDetailPage";

const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => mockNavigate,
	Link: ({ children, className, "aria-label": ariaLabel }: { children: ReactNode; className?: string; "aria-label"?: string }) => <a href="#" aria-label={ariaLabel} className={className}>{children}</a>,
}));
vi.mock("../api/modules", () => ({
	getModules: vi.fn(), getModuleById: vi.fn(), createModule: vi.fn(), updateModule: vi.fn(), deleteModule: vi.fn(),
	getModuleContents: vi.fn(), createModuleContent: vi.fn(), updateModuleContent: vi.fn(), deleteModuleContent: vi.fn(), getClassSubjectOptions: vi.fn(),
}));

const book: LearningModule = {
	id: "book-1", title: "Buku IPA", class_subject_id: "cs-1", description: "<p>Deskripsi <strong>aman</strong></p><script>alert(1)</script>", display_order: 1,
	is_published: true, is_locked: false,
	class_subject: { id: "cs-1", class: { id: "class-1", name: "VII-A" }, subject: { id: "subject-1", name: "IPA" } },
	moduleContents: [
		{ id: "chapter-2", moduleId: "book-1", title: "Bab Kedua", contentType: "pdf", content: `<p>${"Isi rahasia ".repeat(40)}SENTINEL lengkap</p><script>alert(1)</script>`, fileId: null, sortOrder: 2, createdAt: "2026-01-02T00:00:00.000Z" },
		{ id: "chapter-1", moduleId: "book-1", title: "Bab Pertama", contentType: "text", content: "<p>Isi awal</p>", fileId: null, sortOrder: 1, createdAt: "2026-01-01T00:00:00.000Z" },
	],
};

function renderPage(data = book) {
	vi.mocked(api.getModuleById).mockResolvedValue(data);
	const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	return render(<QueryClientProvider client={client}><ModuleDetailPage moduleId="book-1" /></QueryClientProvider>);
}

describe("ModuleDetailPage", () => {
	beforeEach(() => { vi.clearAllMocks(); });
	afterEach(() => { cleanup(); });

	it("shows paper previews in order with plain excerpts, not full chapter content", async () => {
		const { container } = renderPage();
		expect(await screen.findByRole("heading", { name: "Buku IPA" })).toBeTruthy();
		expect(screen.getByText("Isi awal")).toBeTruthy();
		expect(screen.queryByText(/SENTINEL lengkap/)).toBeNull();
		expect(screen.getByText(/PDF/)).toBeTruthy();
		expect(Array.from(container.querySelectorAll("p")).some((element) => element.textContent?.includes("2026"))).toBe(true);
		expect(container.querySelector("script")).toBeNull();
		expect(container.querySelector('[class*="aspect-"]')).toBeTruthy();
	});

	it("opens a chapter from the card and opens the new chapter route in edit mode", async () => {
		renderPage();
		fireEvent.click(await screen.findByRole("link", { name: "Buka bab Bab Pertama" }));
		expect(mockNavigate).toHaveBeenCalledWith(expect.objectContaining({ params: { moduleId: "book-1", chapterId: "chapter-1" } }));
		fireEvent.click(screen.getByRole("button", { name: "Tambah Bab" }));
		expect(mockNavigate).toHaveBeenCalledWith(expect.objectContaining({ params: { moduleId: "book-1", chapterId: "new" } }));
	});

	it("sanitizes the book description and shows the empty state", async () => {
		const { container } = renderPage({ ...book, moduleContents: [] });
		expect(await screen.findByText("Mulai susun buku dengan menambahkan bab pertama.")).toBeTruthy();
		expect(screen.getByRole("link", { name: "Tambah bab baru" })).toBeTruthy();
		expect(container.querySelector("script")).toBeNull();
		expect(container.querySelector("strong")?.textContent).toBe("aman");
	});
});
