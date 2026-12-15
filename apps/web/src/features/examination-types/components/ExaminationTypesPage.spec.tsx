import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ApiError, apiFetch } from "@/lib/api";
import { ExaminationTypeSelect } from "./ExaminationTypeSelect";
import { ExaminationTypesPage } from "./ExaminationTypesPage";

vi.mock("@/features/auth/hooks/useAuth", () => ({
	useAuth: () => ({ user: { id: "admin" } }),
}));
vi.mock("@/lib/api", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/api")>()),
	apiFetch: vi.fn(),
}));
const request = vi.mocked(apiFetch);
const row = { id: "t1", name: "UTS", description: "Tengah semester" };
function page(data: (typeof row)[], currentPage = 1, totalData = data.length) {
	return {
		data,
		meta: {
			currentPage,
			totalData,
			perPage: 10,
			totalPages: Math.ceil(totalData / 10),
		},
	};
}
function mount() {
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	return render(
		<QueryClientProvider client={client}>
			<ExaminationTypesPage />
		</QueryClientProvider>,
	);
}
afterEach(() => {
	cleanup();
	request.mockReset();
});

it("retries failures, shows an empty list, validates names and keeps a server conflict in the form", async () => {
	request
		.mockRejectedValueOnce(new Error("Offline"))
		.mockResolvedValueOnce(page([]));
	mount();
	expect(screen.getByLabelText("Memuat jenis ujian")).toBeTruthy();
	fireEvent.click(await screen.findByText("Coba lagi"));
	fireEvent.click(await screen.findByText("Tambah jenis ujian pertama"));
	const name = screen.getByLabelText("Nama jenis ujian");
	const save = screen.getByText("Simpan");
	fireEvent.change(name, { target: { value: "  " } });
	fireEvent.click(save);
	expect(await screen.findByText("Nama jenis ujian wajib diisi.")).toBeTruthy();
	fireEvent.change(name, { target: { value: "a".repeat(101) } });
	fireEvent.click(save);
	expect(await screen.findByText(/maksimal 100/)).toBeTruthy();
	expect(request).toHaveBeenCalledTimes(2);
	request.mockRejectedValueOnce(
		new ApiError("Nama sudah dipakai", { status: 409 }),
	);
	fireEvent.change(name, { target: { value: "UTS" } });
	fireEvent.click(save);
	expect(
		await within(screen.getByRole("dialog")).findByText("Nama sudah dipakai"),
	).toBeTruthy();
	expect((name as HTMLInputElement).value).toBe("UTS");
});

it("refreshes after create, edit and delete, including clearing a description and retrying an in-use conflict", async () => {
	request
		.mockResolvedValueOnce(page([]))
		.mockResolvedValueOnce({ data: row })
		.mockResolvedValueOnce(page([row]));
	const view = mount();
	fireEvent.click(await screen.findByText("Tambah jenis ujian pertama"));
	fireEvent.change(screen.getByLabelText("Nama jenis ujian"), {
		target: { value: " UTS " },
	});
	fireEvent.change(screen.getByLabelText(/Deskripsi/), {
		target: { value: row.description },
	});
	fireEvent.click(screen.getByText("Simpan"));
	await screen.findByText("UTS");
	expect(request).toHaveBeenCalledWith("/examination-types", {
		method: "POST",
		body: JSON.stringify({ name: "UTS", description: row.description }),
	});
	const updated = { ...row, name: "UAS", description: "" };
	request
		.mockResolvedValueOnce({ data: updated })
		.mockResolvedValueOnce(page([updated]));
	fireEvent.click(screen.getByText("Ubah"));
	fireEvent.change(screen.getByLabelText("Nama jenis ujian"), {
		target: { value: "UAS" },
	});
	fireEvent.change(screen.getByLabelText(/Deskripsi/), {
		target: { value: "" },
	});
	fireEvent.click(screen.getByText("Simpan Perubahan"));
	await screen.findByText("UAS");
	expect(request).toHaveBeenCalledWith("/examination-types/t1", {
		method: "PATCH",
		body: JSON.stringify({ name: "UAS", description: "" }),
	});
	view.unmount();
	request
		.mockResolvedValueOnce(page([updated]))
		.mockRejectedValueOnce(new ApiError("Jenis masih dipakai", { status: 409 }))
		.mockResolvedValueOnce({})
		.mockResolvedValueOnce(page([]));
	mount();
	fireEvent.click(await screen.findByText("Hapus"));
	fireEvent.click(screen.getByText("Hapus Jenis Ujian"));
	expect(
		await within(screen.getByRole("alertdialog")).findByText(
			"Jenis masih dipakai",
		),
	).toBeTruthy();
	fireEvent.click(screen.getByText("Hapus Jenis Ujian"));
	await screen.findByText("Belum ada jenis ujian");
	expect(request).toHaveBeenCalledWith("/examination-types/t1", {
		method: "DELETE",
	});
});

it("requests the next page and resets to page one when searching", async () => {
	request
		.mockResolvedValueOnce(page([row], 1, 11))
		.mockResolvedValueOnce(page([row]))
		.mockResolvedValueOnce(page([{ ...row, name: "UAS" }], 2, 11))
		.mockResolvedValue(page([]));
	mount();
	fireEvent.click(await screen.findByLabelText("Halaman berikutnya"));
	await screen.findByText("UAS");
	expect(request).toHaveBeenLastCalledWith(
		"/examination-types?page=2&limit=10",
	);
	fireEvent.change(screen.getByLabelText("Cari jenis ujian"), {
		target: { value: " lisan & praktik " },
	});
	await waitFor(() =>
		expect(request).toHaveBeenLastCalledWith(
			"/examination-types?page=1&limit=10&search=lisan+%26+praktik",
		),
	);
	expect(await screen.findByText("Tidak ada hasil yang cocok")).toBeTruthy();
});

it("offers a link to the master when the institution has no options", async () => {
	request.mockResolvedValueOnce(page([]));
	render(
		<QueryClientProvider client={new QueryClient()}>
			<ExaminationTypeSelect />
		</QueryClientProvider>,
	);
	expect(
		(await screen.findByRole("link", { name: "Jenis Ujian" })).getAttribute(
			"href",
		),
	).toBe("/examination-types");
});

it("returns to the previous page when the last row on page two is deleted", async () => {
	request
		.mockResolvedValueOnce(page([row], 1, 11))
		.mockResolvedValueOnce(page([row]))
		.mockResolvedValueOnce(page([{ ...row, id: "t2", name: "UAS" }], 2, 11))
		.mockResolvedValueOnce({})
		.mockResolvedValueOnce(page([], 2, 10))
		.mockResolvedValueOnce(page([row], 1, 10))
		.mockResolvedValueOnce(page([row], 1, 10));
	mount();
	fireEvent.click(await screen.findByLabelText("Halaman berikutnya"));
	await screen.findByText("UAS");
	fireEvent.click(screen.getByText("Hapus"));
	fireEvent.click(screen.getByText("Hapus Jenis Ujian"));
	await screen.findByText("UTS");
	expect(request).toHaveBeenLastCalledWith(
		"/examination-types?page=1&limit=10",
	);
});

it("counts descriptions across all pages and keeps totals independent from search and page size", async () => {
	const types = Array.from({ length: 21 }, (_, i) => ({
		...row,
		id: String(i),
		name: `Ujian ${i}`,
		description: i < 7 ? "  " : row.description,
	}));
	request.mockImplementation(async (path) => {
		const params = new URL(path, "http://localhost").searchParams;
		const limit = Number(params.get("limit"));
		const current = Number(params.get("page"));
		const items = params.get("search") ? types.slice(0, 1) : types;
		return {
			data: items.slice((current - 1) * limit, current * limit),
			meta: {
				totalData: items.length,
				currentPage: current,
				perPage: limit,
				totalPages: Math.ceil(items.length / limit),
			},
		};
	});
	mount();
	const stats = within(screen.getByLabelText("Ringkasan jenis ujian"));
	await stats.findByText("67%");
	expect(stats.getByText("21")).toBeTruthy();
	expect(stats.getByText("14")).toBeTruthy();
	expect(stats.getByText("7")).toBeTruthy();
	expect(
		(screen.getByLabelText("Halaman sebelumnya") as HTMLButtonElement).disabled,
	).toBe(true);
	fireEvent.click(screen.getByLabelText("Halaman 3"));
	await screen.findByText("21–21");
	expect(screen.getByLabelText("Halaman 3").getAttribute("aria-current")).toBe(
		"page",
	);
	expect(
		(screen.getByLabelText("Halaman berikutnya") as HTMLButtonElement).disabled,
	).toBe(true);
	fireEvent.change(screen.getByLabelText("Ukuran halaman"), {
		target: { value: "25" },
	});
	await screen.findByText("1–21");
	expect(screen.getByLabelText("Halaman 1").getAttribute("aria-current")).toBe(
		"page",
	);
	fireEvent.change(screen.getByLabelText("Cari jenis ujian"), {
		target: { value: "Ujian 0" },
	});
	await screen.findByText("1–1");
	expect(stats.getByText("67%")).toBeTruthy();
	expect(stats.getByText("21")).toBeTruthy();
});
