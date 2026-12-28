import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ExaminationTaskFormPage } from "./ExaminationTaskFormPage";

const typeId = "2889c644-a5ef-455f-925e-8e0d42ebda39";
const save = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/features/examination-types/hooks/useExaminationTypes", () => ({
	useExaminationTypeOptions: () => ({
		data: [{ id: typeId, name: "Praktik" }],
	}),
}));
const task = {
	title: "Soal latihan",
	examinationTypeId: typeId,
	file: null,
	isPublished: false,
	questions: [],
};
vi.mock("./hooks", () => ({
	useExaminationTask: (_: string, id: string) => ({
		data: id ? task : undefined,
	}),
	useCreateExaminationTask: () => ({ mutateAsync: save }),
	useUpdateExaminationTask: () => ({ mutateAsync: save }),
	useUploadExaminationTaskFile: () => ({}),
}));
beforeEach(() => {
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe = vi.fn();
			unobserve = vi.fn();
			disconnect = vi.fn();
		},
	);
});
afterEach(() => {
	vi.unstubAllGlobals();
	cleanup();
	save.mockReset();
});
it("starts without a type and submits the option selected in Pengaturan", async () => {
	render(<ExaminationTaskFormPage examinationId="exam" />);
	fireEvent.click(screen.getByText("Pengaturan"));
	const select = screen.getByLabelText("Jenis Ujian") as HTMLSelectElement;
	expect(select.value).toBe("");
	fireEvent.change(screen.getByLabelText("Judul tugas ujian"), {
		target: { value: "Latihan" },
	});
	fireEvent.change(select, { target: { value: typeId } });
	fireEvent.click(screen.getByText("Simpan sebagai Draf"));
	await waitFor(() =>
		expect(save).toHaveBeenCalledWith(
			expect.objectContaining({ examinationTypeId: typeId }),
		),
	);
});
it("loads the task's own type and sends null when cleared", async () => {
	render(<ExaminationTaskFormPage examinationId="exam" taskId="task" />);
	fireEvent.click(screen.getByText("Pengaturan"));
	const select = screen.getByLabelText("Jenis Ujian") as HTMLSelectElement;
	expect(select.value).toBe(typeId);
	fireEvent.change(select, { target: { value: "" } });
	fireEvent.click(screen.getByText("Simpan sebagai Draf"));
	await waitFor(() =>
		expect(save).toHaveBeenCalledWith({
			taskId: "task",
			input: expect.objectContaining({ examinationTypeId: null }),
		}),
	);
});

it("keeps hidden question controls positioned inside the form as questions grow", () => {
	render(<ExaminationTaskFormPage examinationId="exam" />);
	const add = screen.getByText("Tambah soal");
	fireEvent.click(add);
	fireEvent.click(add);
	const form = add.closest("form");
	expect(form?.classList.contains("relative")).toBe(true);
	expect(form?.querySelector('[aria-live="polite"]')?.textContent).toContain(
		"2 soal",
	);
});

it("confirms removal of a filled question without leaving the form", () => {
	render(<ExaminationTaskFormPage examinationId="exam" />);
	fireEvent.click(screen.getByText("Tambah soal"));
	fireEvent.change(screen.getByPlaceholderText("Pertanyaan"), {
		target: { value: "Berapa hasil 2 + 2?" },
	});
	fireEvent.click(screen.getByText("Hapus"));
	fireEvent.click(within(screen.getByRole("alertdialog")).getByText("Batal"));
	expect(screen.getByDisplayValue("Berapa hasil 2 + 2?")).toBeTruthy();
	fireEvent.click(screen.getByText("Hapus"));
	fireEvent.click(screen.getByText("Hapus pertanyaan"));
	expect(screen.queryByPlaceholderText("Pertanyaan")).toBeNull();
	expect(save).not.toHaveBeenCalled();
});
