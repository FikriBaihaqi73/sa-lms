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
import type { ClassSubjectOption } from "../types";
import { ModuleCreatePage } from "./ModuleCreatePage";

const mockNavigate = vi.fn();

vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => mockNavigate,
}));

vi.mock("../api/modules", () => ({
	getClassSubjectOptions: vi.fn(),
	createModule: vi.fn(),
	createModuleContent: vi.fn(),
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
		label: "IPA - VII-B",
		className: "VII-B",
		subjectName: "IPA",
	},
];

function renderPage() {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false },
		},
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<ModuleCreatePage />
		</QueryClientProvider>,
	);
}

describe("ModuleCreatePage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(api.getClassSubjectOptions).mockResolvedValue(
			mockClassSubjectOptions,
		);
	});

	afterEach(() => {
		cleanup();
	});

	it("renders book title, description editor, metadata, and actions without a readstate badge", async () => {
		const { container } = renderPage();

		expect(
			screen.getByRole("heading", { name: "Tambah Buku" }),
		).toBeTruthy();
		expect(screen.getByLabelText(/Judul Buku/i)).toBeTruthy();
		expect(container.querySelector(".ql-editor")).toBeTruthy();
		expect(screen.queryByTestId("quill-readstate-badge")).toBeNull();
		expect(screen.getByText("Metadata Buku")).toBeTruthy();

		await waitFor(() => {
			expect(
				screen.getByRole("option", { name: "Matematika - X-A" }),
			).toBeTruthy();
		});

		expect(screen.getByRole("button", { name: /Simpan Buku/i })).toBeTruthy();
		expect(screen.getByRole("button", { name: /Batal/i })).toBeTruthy();
	});

	it("requires a book title but allows an empty description", async () => {
		renderPage();

		await waitFor(() => {
			expect(
				screen.getByRole("option", { name: "Matematika - X-A" }),
			).toBeTruthy();
		});

		const saveBtn = screen.getByRole("button", { name: /Simpan Buku/i });
		fireEvent.click(saveBtn);

		expect(screen.getByText("Judul buku wajib diisi")).toBeTruthy();
		expect(api.createModule).not.toHaveBeenCalled();
		const titleInput = screen.getByLabelText(/Judul Buku/i);
		fireEvent.change(titleInput, { target: { value: "Bab 1 IPA" } });
		fireEvent.click(saveBtn);
		await waitFor(() => expect(api.createModule).toHaveBeenCalledWith(expect.objectContaining({ title: "Bab 1 IPA", description: "" })));
	});

	it("updates readstate on input and creates a book without adding a chapter", async () => {
		vi.mocked(api.createModule).mockResolvedValue({
			id: "mod-new",
			title: "IPA Bab 1: Ekosistem",
			class_subject_id: "cs-2",
			description: "<p>Pembahasan komponen biotik dan abiotik.</p>",
			display_order: 2,
			is_published: true,
			is_locked: false,
		});

		const { container } = renderPage();

		await waitFor(() => {
			expect(screen.getByRole("option", { name: "IPA - VII-B" })).toBeTruthy();
		});

		fireEvent.change(screen.getByLabelText(/Judul Buku/i), {
			target: { value: "IPA Bab 1: Ekosistem" },
		});

		const qlEditor = container.querySelector(".ql-editor") as HTMLElement;
		qlEditor.innerHTML = "<p>Pembahasan komponen biotik dan abiotik.</p>";
		fireEvent.input(qlEditor);

		await waitFor(() => {
				expect(screen.queryByTestId("quill-readstate-badge")).toBeNull();
		});
		expect(screen.getByText("Siap Disimpan")).toBeTruthy();

		// Toggle read-only preview
		const previewBtn = screen.getByRole("button", {
			name: /Pratinjau Read-Only/i,
		});
		fireEvent.click(previewBtn);
		expect(screen.getByText("Read-Only")).toBeTruthy();
		expect(qlEditor.getAttribute("contenteditable")).toBe("false");

		fireEvent.click(
			screen.getByRole("button", { name: /Kembali ke Mode Edit/i }),
		);
		expect(screen.getByText("Edit")).toBeTruthy();
		expect(qlEditor.getAttribute("contenteditable")).toBe("true");

		// Metadata fields
		fireEvent.change(screen.getByLabelText(/Mata Pelajaran Kelas/i), {
			target: { value: "cs-2" },
		});
		fireEvent.change(screen.getByLabelText(/Urutan Buku/i), {
			target: { value: "2" },
		});
		fireEvent.click(screen.getByLabelText(/Terbitkan Buku/i));

		fireEvent.click(screen.getByRole("button", { name: /Simpan Buku/i }));

		await waitFor(() => {
			expect(api.createModule).toHaveBeenCalledWith({
				title: "IPA Bab 1: Ekosistem",
				class_subject_id: "cs-2",
				description: "<p>Pembahasan komponen biotik dan abiotik.</p>",
				display_order: 2,
				is_published: true,
				is_locked: false,
			});
			expect(mockNavigate).toHaveBeenCalledWith({ to: "/modules" });
		});
		expect(api.createModuleContent).not.toHaveBeenCalled();
	});

	it("navigates back to /modules when clicking Batal", async () => {
		renderPage();

		fireEvent.click(screen.getByRole("button", { name: /Batal/i }));
		expect(mockNavigate).toHaveBeenCalledWith({ to: "/modules" });
	});
});
