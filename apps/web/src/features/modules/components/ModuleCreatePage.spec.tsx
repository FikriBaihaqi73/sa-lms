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

	it("renders 2-column boxy layout with title input, Quill editor readstate, metadata sidebar, and actions", async () => {
		const { container } = renderPage();

		expect(
			screen.getByRole("heading", { name: "Tambah Modul Pembelajaran" }),
		).toBeTruthy();
		expect(screen.getByLabelText(/Judul Modul/i)).toBeTruthy();
		expect(container.querySelector(".ql-editor")).toBeTruthy();
		expect(screen.getByTestId("quill-readstate-badge").textContent).toBe(
			"Readstate: Kosong",
		);
		expect(screen.getByText("Metadata Modul")).toBeTruthy();

		await waitFor(() => {
			expect(
				screen.getByRole("option", { name: "Matematika - X-A" }),
			).toBeTruthy();
		});

		expect(screen.getByRole("button", { name: /Simpan Modul/i })).toBeTruthy();
		expect(screen.getByRole("button", { name: /Batal/i })).toBeTruthy();
	});

	it("validates empty title and empty Quill content before submitting", async () => {
		const { container } = renderPage();

		await waitFor(() => {
			expect(
				screen.getByRole("option", { name: "Matematika - X-A" }),
			).toBeTruthy();
		});

		const saveBtn = screen.getByRole("button", { name: /Simpan Modul/i });
		fireEvent.click(saveBtn);

		expect(screen.getByText("Judul modul wajib diisi")).toBeTruthy();
		expect(
			screen.getByText("Konten modul wajib diisi dan tidak boleh kosong"),
		).toBeTruthy();
		expect(api.createModule).not.toHaveBeenCalled();

		// Whitespace-only editor input must still fail empty-content validation
		const titleInput = screen.getByLabelText(/Judul Modul/i);
		fireEvent.change(titleInput, { target: { value: "Bab 1 IPA" } });

		const qlEditor = container.querySelector(".ql-editor") as HTMLElement;
		qlEditor.innerHTML = "<p>   </p>";
		fireEvent.input(qlEditor);

		await waitFor(() => {
			fireEvent.click(saveBtn);
			expect(
				screen.getByText("Konten modul wajib diisi dan tidak boleh kosong"),
			).toBeTruthy();
		});
		expect(api.createModule).not.toHaveBeenCalled();
	});

	it("updates readstate on input, toggles read-only preview, and submits valid module to /modules", async () => {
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

		fireEvent.change(screen.getByLabelText(/Judul Modul/i), {
			target: { value: "IPA Bab 1: Ekosistem" },
		});

		const qlEditor = container.querySelector(".ql-editor") as HTMLElement;
		qlEditor.innerHTML = "<p>Pembahasan komponen biotik dan abiotik.</p>";
		fireEvent.input(qlEditor);

		await waitFor(() => {
			expect(screen.getByTestId("quill-readstate-badge").textContent).toBe(
				"Readstate: Terisi",
			);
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
		fireEvent.change(screen.getByLabelText(/Urutan Tampil/i), {
			target: { value: "2" },
		});
		fireEvent.click(screen.getByLabelText(/Terbitkan Modul/i));

		fireEvent.click(screen.getByRole("button", { name: /Simpan Modul/i }));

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
	});

	it("navigates back to /modules when clicking Batal", async () => {
		renderPage();

		fireEvent.click(screen.getByRole("button", { name: /Batal/i }));
		expect(mockNavigate).toHaveBeenCalledWith({ to: "/modules" });
	});
});
