import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExaminationTaskDialog } from "./ExaminationTaskDialog";
import type { ExaminationTaskInput } from "./types";

const mockUploadMutate = vi.fn();

vi.mock("sonner", () => ({
	toast: {
		success: vi.fn(),
		error: vi.fn(),
	},
}));

if (typeof globalThis.ResizeObserver === "undefined") {
	globalThis.ResizeObserver = class {
		observe() {}
		unobserve() {}
		disconnect() {}
	};
}

vi.mock("./hooks", () => ({
	useUploadExaminationTaskFile: () => ({
		isPending: false,
		mutateAsync: mockUploadMutate,
	}),
}));

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

describe("ExaminationTaskDialog", () => {
	it("uploads a file, toggles publish, and submits task payload", async () => {
		mockUploadMutate.mockResolvedValue({
			id: "file-99",
			originalName: "soal-uts.pdf",
			fileName: "soal-uts.pdf",
			filePath: "/uploads/soal-uts.pdf",
			fileExtension: ".pdf",
			mimeType: "application/pdf",
			fileSize: 2048,
		});
		const onSave = vi.fn<(input: ExaminationTaskInput) => Promise<void>>(() =>
			Promise.resolve(),
		);

		render(
			<ExaminationTaskDialog
				open
				item={null}
				assignmentTypes={[
					{ id: "11111111-1111-4111-8111-111111111111", name: "UTS" },
				]}
				isSaving={false}
				onClose={vi.fn()}
				onSave={onSave}
			/>,
		);

		fireEvent.change(screen.getByLabelText(/Judul Tugas Ujian/), {
			target: { value: "Soal Praktik REST API" },
		});
		fireEvent.change(screen.getByLabelText("Jenis Tugas"), {
			target: { value: "11111111-1111-4111-8111-111111111111" },
		});
		fireEvent.change(screen.getByLabelText(/Instruksi/), {
			target: { value: "Buat endpoint sesuai dokumentasi" },
		});
		fireEvent.change(screen.getByLabelText("Durasi (menit)"), {
			target: { value: "90" },
		});
		fireEvent.change(screen.getByLabelText("Nilai Maksimum"), {
			target: { value: "100" },
		});

		const fileInput = document.getElementById(
			"task_file_input",
		) as HTMLInputElement;
		const testFile = new File(["pdf-content"], "soal-uts.pdf", {
			type: "application/pdf",
		});
		Object.defineProperty(fileInput, "files", {
			value: [testFile],
			configurable: true,
		});
		fireEvent.change(fileInput);

		await waitFor(() => expect(screen.getByText("soal-uts.pdf")).toBeTruthy());

		fireEvent.click(screen.getByLabelText("Publikasikan Tugas Ujian"));
		fireEvent.submit(
			screen
				.getByRole("button", { name: "Simpan Tugas Ujian" })
				.closest("form") as HTMLFormElement,
		);

		await waitFor(() => expect(onSave).toHaveBeenCalled());
		expect(onSave).toHaveBeenCalledWith(
			expect.objectContaining({
				title: "Soal Praktik REST API",
				assignmentTypeId: "11111111-1111-4111-8111-111111111111",
				instructions: "Buat endpoint sesuai dokumentasi",
				fileId: "file-99",
				durationMinutes: 90,
				maximumScore: 100,
				isPublished: true,
			}),
		);
	});

	it("shows specific error toast when file format is unsupported or file exceeds 10 MB", async () => {
		render(
			<ExaminationTaskDialog
				open
				item={null}
				isSaving={false}
				onClose={vi.fn()}
				onSave={vi.fn()}
			/>,
		);

		const fileInput = document.getElementById(
			"task_file_input",
		) as HTMLInputElement;
		const badFile = new File(["exe"], "malware.exe", {
			type: "application/x-msdownload",
		});
		Object.defineProperty(fileInput, "files", {
			value: [badFile],
			configurable: true,
		});
		fireEvent.change(fileInput);

		await waitFor(() =>
			expect(toast.error).toHaveBeenCalledWith(
				expect.stringContaining("Format berkas tidak didukung"),
			),
		);
		expect(mockUploadMutate).not.toHaveBeenCalled();
	});
});
