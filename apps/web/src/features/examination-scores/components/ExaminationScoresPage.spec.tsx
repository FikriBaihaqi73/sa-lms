// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	createExaminationScoreApi,
	getAcademicYearsApi,
	getAllExaminationScoresApi,
	getClassesApi,
	getClassStudentsApi,
	getExaminationScoresByExamApi,
	getExaminationsApi,
	getGradesApi,
	updateExaminationScoreApi,
} from "../api/examination-scores";
import type {
	AcademicYearOption,
	ClassOption,
	ExaminationOption,
	ExaminationScoreItem,
	StandardGrade,
	StudentParticipant,
} from "../types";
import { ExaminationScoresPage } from "./ExaminationScoresPage";

vi.mock("../api/examination-scores", () => ({
	getAcademicYearsApi: vi.fn(),
	getClassesApi: vi.fn(),
	getExaminationsApi: vi.fn(),
	getClassStudentsApi: vi.fn(),
	getAllExaminationScoresApi: vi.fn(),
	getExaminationScoresByExamApi: vi.fn(),
	getGradesApi: vi.fn(),
	createExaminationScoreApi: vi.fn(),
	updateExaminationScoreApi: vi.fn(),
	deleteExaminationScoreApi: vi.fn(),
}));

const mockAcademicYears: AcademicYearOption[] = [
	{
		id: "ay-1",
		name: "2026/2027",
		academic_year: "2026/2027",
		is_active: true,
		label: "2026/2027 (Aktif)",
	},
	{
		id: "ay-2",
		name: "2025/2026",
		academic_year: "2025/2026",
		is_active: false,
		label: "2025/2026",
	},
];

const mockClasses: ClassOption[] = [
	{
		id: "cls-1",
		name: "Kelas Informatika A",
		grade_level: 10,
		academic_year_id: "ay-1",
	},
	{
		id: "cls-3",
		name: "Kelas Informatika C",
		grade_level: 11,
		academic_year_id: "ay-1",
	},
	{
		id: "cls-2",
		name: "Kelas Informatika B",
		grade_level: 10,
		academic_year_id: "ay-2",
	},
];

const mockExaminations: ExaminationOption[] = [
	{
		id: "exam-1",
		title: "Ujian Akhir Semester (UAS)",
		duration: 90,
		maximumScore: 100,
		examinationDate: "2026-11-20T08:00:00.000Z",
		classSubject: {
			id: "cs-1",
			class: { id: "cls-1", name: "Kelas Informatika A" },
			subject: { id: "sub-1", name: "Pemrograman Web" },
			academic_year: { id: "ay-1", academic_year: "2026/2027" },
		},
		assignmentType: { id: "at-1", name: "Ujian Utama" },
	},
	{
		id: "exam-2",
		title: "Kuis Teori Algoritma",
		duration: 45,
		maximumScore: 100,
		examinationDate: "2026-11-22T08:00:00.000Z",
		classSubject: {
			id: "cs-2",
			class: { id: "cls-3", name: "Kelas Informatika C" },
			subject: { id: "sub-2", name: "Struktur Data" },
			academic_year: { id: "ay-1", academic_year: "2026/2027" },
		},
		assignmentType: { id: "at-2", name: "Kuis" },
	},
];

const mockStudentsClass1: StudentParticipant[] = [
	{
		studentId: "stu-1",
		studentNumber: "101",
		fullName: "Budi Santoso",
		className: "Kelas Informatika A",
	},
	{
		studentId: "stu-2",
		studentNumber: "102",
		fullName: "Siti Rahma",
		className: "Kelas Informatika A",
	},
	{
		studentId: "stu-3",
		studentNumber: "103",
		fullName: "Ahmad Dahlan",
		className: "Kelas Informatika A",
	},
];

const mockStudentsClass3: StudentParticipant[] = [
	{
		studentId: "stu-4",
		studentNumber: "104",
		fullName: "Dewi Lestari",
		className: "Kelas Informatika C",
	},
];

const mockScores: ExaminationScoreItem[] = [
	{
		id: "sc-1",
		examinationId: "exam-1",
		studentId: "stu-1",
		score: 92.5,
		notes: "Pemahaman arsitektur sangat mendalam",
		gradedBy: "u-grader",
		gradedAt: "2026-11-18T09:00:00.000Z",
		createdAt: "2026-11-18T09:00:00.000Z",
		updatedAt: "2026-11-18T09:00:00.000Z",
		grader: {
			id: "u-grader",
			email: "grader@school.ac.id",
			profile: { id: "p-1", fullName: "Dosen Penguji Utama" },
		},
	},
	{
		id: "sc-2",
		examinationId: "exam-1",
		studentId: "stu-2",
		score: 65.0,
		notes: "Perlu bimbingan relasi database",
		gradedBy: "u-grader",
		gradedAt: "2026-11-18T09:30:00.000Z",
		createdAt: "2026-11-18T09:30:00.000Z",
		updatedAt: "2026-11-18T09:30:00.000Z",
		grader: {
			id: "u-grader",
			email: "grader@school.ac.id",
			profile: { id: "p-1", fullName: "Dosen Penguji Utama" },
		},
	},
];

const mockGrades: StandardGrade[] = [
	{
		id: "g-1",
		grade: "A",
		minimumScore: 85,
		maximumScore: 100,
		description: "Sangat Memuaskan",
	},
	{
		id: "g-2",
		grade: "B",
		minimumScore: 70,
		maximumScore: 84.99,
		description: "Baik",
	},
	{
		id: "g-3",
		grade: "C",
		minimumScore: 55,
		maximumScore: 69.99,
		description: "Cukup",
	},
	{
		id: "g-4",
		grade: "D",
		minimumScore: 40,
		maximumScore: 54.99,
		description: "Kurang",
	},
	{
		id: "g-5",
		grade: "E",
		minimumScore: 0,
		maximumScore: 39.99,
		description: "Gagal",
	},
];

describe("ExaminationScoresPage Component", () => {
	let queryClient: QueryClient;

	beforeEach(() => {
		vi.clearAllMocks();
		queryClient = new QueryClient({
			defaultOptions: {
				queries: { retry: false, gcTime: 0 },
			},
		});

		vi.mocked(getAcademicYearsApi).mockResolvedValue(mockAcademicYears);
		vi.mocked(getClassesApi).mockResolvedValue(mockClasses);
		vi.mocked(getExaminationsApi).mockResolvedValue(mockExaminations);
		vi.mocked(getClassStudentsApi).mockImplementation(async (classId) => {
			if (classId === "cls-1") return mockStudentsClass1;
			if (classId === "cls-3") return mockStudentsClass3;
			return [];
		});
		vi.mocked(getAllExaminationScoresApi).mockResolvedValue(mockScores);
		vi.mocked(getExaminationScoresByExamApi).mockResolvedValue(mockScores);
		vi.mocked(getGradesApi).mockResolvedValue(mockGrades);
		vi.mocked(createExaminationScoreApi).mockResolvedValue({
			id: "sc-new",
			examinationId: "exam-1",
			studentId: "stu-3",
			score: 90,
			notes: "Sangat baik",
			gradedBy: "u-grader",
			gradedAt: "2026-11-18T10:00:00.000Z",
		});
		vi.mocked(updateExaminationScoreApi).mockResolvedValue({
			id: "sc-1",
			examinationId: "exam-1",
			studentId: "stu-1",
			score: 95,
			notes: "Diperbarui",
			gradedBy: "u-grader",
			gradedAt: "2026-11-18T10:05:00.000Z",
		});
	});

	afterEach(() => {
		cleanup();
	});

	const renderComponent = () =>
		render(
			<QueryClientProvider client={queryClient}>
				<ExaminationScoresPage />
			</QueryClientProvider>,
		);

	it("harus langsung menampilkan daftar siswa yang mengikuti ujian beserta nilai masing-masing saat halaman dibuka", async () => {
		renderComponent();

		// 1. Header & Aksi Utama
		expect(screen.getByText("EVALUASI & HASIL AKADEMIK")).toBeTruthy();
		expect(screen.getByText("Nilai Ujian (Examination Scores)")).toBeTruthy();
		expect(screen.getByText("Input / Koreksi Nilai")).toBeTruthy();
		expect(screen.queryByText("Ekspor Rekap Nilai")).toBeNull();

		// 2. Pastikan tidak ada lagi selector kartu ujian terpisah
		expect(
			screen.queryByText(/Klik salah satu kartu ujian untuk memuat peserta/i),
		).toBeNull();

		// 3. Peserta lintas ujian/kelas langsung tampil bersamaan di satu tabel utama
		await waitFor(() => {
			expect(screen.getByText("Budi Santoso")).toBeTruthy();
			expect(screen.getByText("Siti Rahma")).toBeTruthy();
			expect(screen.getByText("Ahmad Dahlan")).toBeTruthy();
			expect(screen.getByText("Dewi Lestari")).toBeTruthy();
		});

		// 4. Judul ujian tampil langsung di baris tabel
		expect(
			screen.getAllByText("Ujian Akhir Semester (UAS)").length,
		).toBeGreaterThan(0);
		expect(screen.getAllByText("Kuis Teori Algoritma").length).toBeGreaterThan(
			0,
		);

		// 5. Statistik 4 Kartu: 2 dari 4 total peserta ujian dinilai (50%)
		await waitFor(() => {
			expect(screen.getByText("2 / 4")).toBeTruthy();
			expect(screen.getByText("50%")).toBeTruthy();
			expect(screen.getByText("2 Siswa")).toBeTruthy();
		});
		expect(screen.getAllByText("78.75").length).toBeGreaterThan(0);
	});

	it("harus menampilkan nilai numerik, predikat dinamis, serta tombol Edit/Input Nilai", async () => {
		renderComponent();

		await waitFor(() => {
			expect(screen.getByText("Budi Santoso")).toBeTruthy();
			expect(screen.getByText("Dewi Lestari")).toBeTruthy();
		});

		// Budi: 92.50 -> Grade A
		expect(screen.getByText("92.50")).toBeTruthy();
		expect(screen.getAllByText("A").length).toBeGreaterThan(0);

		// Siti: 65.00 -> Grade C
		expect(screen.getByText("65.00")).toBeTruthy();
		expect(screen.getAllByText("C").length).toBeGreaterThan(0);

		// Ahmad & Dewi: belum dinilai -> tombol "Input Nilai"
		expect(screen.getAllByText("Input Nilai").length).toBe(2);

		// Budi & Siti: sudah dinilai -> tombol "Edit Nilai"
		expect(screen.getAllByText("Edit Nilai").length).toBe(2);
	});

	it("harus memfilter daftar berdasarkan pencarian nama siswa, NIS, atau judul ujian", async () => {
		renderComponent();

		await waitFor(() => {
			expect(screen.getByText("Budi Santoso")).toBeTruthy();
			expect(screen.getByText("Dewi Lestari")).toBeTruthy();
		});

		const searchInput = screen.getByPlaceholderText(
			"Cari nama siswa, NIS, atau mata ujian...",
		);

		// Filter berdasarkan nama siswa
		fireEvent.change(searchInput, { target: { value: "Siti" } });
		expect(screen.getByText("Siti Rahma")).toBeTruthy();
		expect(screen.queryByText("Budi Santoso")).toBeNull();
		expect(screen.queryByText("Dewi Lestari")).toBeNull();

		// Filter berdasarkan judul ujian
		fireEvent.change(searchInput, { target: { value: "Algoritma" } });
		expect(screen.getByText("Dewi Lestari")).toBeTruthy();
		expect(screen.queryByText("Siti Rahma")).toBeNull();
	});

	it("harus memfilter daftar berdasarkan status nilai, kelas, dan mata ujian", async () => {
		renderComponent();

		await waitFor(() => {
			expect(screen.getByText("Budi Santoso")).toBeTruthy();
			expect(screen.getByText("Dewi Lestari")).toBeTruthy();
		});

		const statusSelect = screen.getByLabelText(/STATUS NILAI/i);
		fireEvent.change(statusSelect, { target: { value: "ungraded" } });
		expect(screen.getByText("Ahmad Dahlan")).toBeTruthy();
		expect(screen.getByText("Dewi Lestari")).toBeTruthy();
		expect(screen.queryByText("Budi Santoso")).toBeNull();

		fireEvent.change(statusSelect, { target: { value: "graded" } });
		expect(screen.getByText("Budi Santoso")).toBeTruthy();
		expect(screen.getByText("Siti Rahma")).toBeTruthy();
		expect(screen.queryByText("Ahmad Dahlan")).toBeNull();

		// Reset status lalu filter berdasarkan mata ujian
		fireEvent.change(statusSelect, { target: { value: "all" } });
		const examSelect = screen.getByLabelText(/MATA UJIAN/i);
		fireEvent.change(examSelect, { target: { value: "exam-2" } });

		await waitFor(() => {
			expect(screen.getByText("Dewi Lestari")).toBeTruthy();
			expect(screen.queryByText("Budi Santoso")).toBeNull();
		});

		// Reset semua filter
		const resetBtn = screen.getByTitle("Reset filter & pencarian");
		fireEvent.click(resetBtn);

		await waitFor(() => {
			expect(screen.getByText("Budi Santoso")).toBeTruthy();
			expect(screen.getByText("Dewi Lestari")).toBeTruthy();
		});
	});

	it("harus menyesuaikan daftar opsi kelas untuk tahun ajaran terpilih", async () => {
		renderComponent();

		await waitFor(() => {
			expect(
				screen.getByRole("option", { name: "Kelas Informatika A" }),
			).toBeTruthy();
		});
		expect(
			screen.queryByRole("option", { name: "Kelas Informatika B" }),
		).toBeNull();

		const aySelect = screen.getByLabelText(/TAHUN AJARAN/i);
		fireEvent.change(aySelect, { target: { value: "ay-2" } });

		await waitFor(() => {
			expect(
				screen.getByRole("option", { name: "Kelas Informatika B" }),
			).toBeTruthy();
			expect(
				screen.queryByRole("option", { name: "Kelas Informatika A" }),
			).toBeNull();
		});
	});

	it("harus membuka modal input nilai dari tombol header, memilih ujian & siswa, lalu menyimpan skor baru", async () => {
		renderComponent();

		await waitFor(() => {
			expect(screen.getByText("Budi Santoso")).toBeTruthy();
		});

		const topButton = screen.getByText("Input / Koreksi Nilai");
		fireEvent.click(topButton);

		const dialog = screen.getByRole("dialog");
		expect(within(dialog).getByText("Input Nilai Ujian Siswa")).toBeTruthy();

		const examSelect = within(dialog).getByLabelText(/Mata Ujian/i);
		fireEvent.change(examSelect, { target: { value: "exam-1" } });

		const studentSelect = within(dialog).getByLabelText(
			"Pilih Siswa Peserta Ujian",
		);
		fireEvent.change(studentSelect, { target: { value: "stu-3" } });

		const preset90 = screen.getByRole("button", { name: "90" });
		fireEvent.click(preset90);

		const scoreInput = screen.getByLabelText(
			/Skor Nilai Ujian/i,
		) as HTMLInputElement;
		expect(scoreInput.value).toBe("90");

		expect(
			screen.getByText("Pratinjau Predikat (Standar Penilaian)"),
		).toBeTruthy();

		const submitBtn = screen.getByRole("button", { name: "Simpan Skor Nilai" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(createExaminationScoreApi).toHaveBeenCalledWith(
				expect.objectContaining({
					examinationId: "exam-1",
					studentId: "stu-3",
					score: 90,
				}),
			);
		});
	});

	it("harus membuka modal koreksi nilai dengan ujian dan siswa terkunci saat mengklik 'Edit Nilai'", async () => {
		renderComponent();

		await waitFor(() => {
			expect(screen.getByText("Budi Santoso")).toBeTruthy();
		});

		const editButtons = screen.getAllByText("Edit Nilai");
		fireEvent.click(editButtons[0]);

		expect(screen.getByText("Koreksi Nilai Ujian")).toBeTruthy();
		expect(screen.getByText("Terkunci")).toBeTruthy();

		const scoreInput = screen.getByLabelText(
			/Skor Nilai Ujian/i,
		) as HTMLInputElement;
		expect(scoreInput.value).toBe("92.5");

		const notesInput = screen.getByLabelText(/Catatan Penguji/i);
		fireEvent.change(notesInput, {
			target: { value: "Catatan evaluasi tambahan" },
		});

		const submitBtn = screen.getByRole("button", { name: "Simpan Skor Nilai" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(updateExaminationScoreApi).toHaveBeenCalledWith(
				"sc-1",
				expect.objectContaining({
					score: 92.5,
					notes: "Catatan evaluasi tambahan",
				}),
			);
		});
	});

	it("harus membuka modal audit metadata saat mengklik ikon mata", async () => {
		renderComponent();

		await waitFor(() => {
			expect(screen.getByText("Budi Santoso")).toBeTruthy();
		});

		const auditButtons = screen.getAllByTitle("Lihat Metadata Audit");
		fireEvent.click(auditButtons[0]);

		expect(screen.getByText("Audit Metadata Penilaian")).toBeTruthy();
		expect(screen.getByText("sc-1")).toBeTruthy();
		expect(screen.getAllByText("Dosen Penguji Utama").length).toBeGreaterThan(
			0,
		);
		expect(
			screen.getAllByText("Pemahaman arsitektur sangat mendalam").length,
		).toBeGreaterThan(0);

		const closeBtns = screen.getAllByRole("button", { name: "Tutup" });
		fireEvent.click(closeBtns[0]);
	});

	it("tombol Input / Koreksi Nilai tetap dapat diklik meskipun daftar ujian kosong", async () => {
		vi.mocked(getExaminationsApi).mockResolvedValue([]);
		vi.mocked(getAllExaminationScoresApi).mockResolvedValue([]);

		renderComponent();

		await waitFor(() => {
			expect(
				screen.getByText("Belum ada peserta atau nilai ujian"),
			).toBeTruthy();
		});

		const topButton = screen.getByRole("button", {
			name: /Input \/ Koreksi Nilai/i,
		}) as HTMLButtonElement;
		expect(topButton.disabled).toBe(false);

		fireEvent.click(topButton);

		const dialog = screen.getByRole("dialog");
		expect(
			within(dialog).getByText(
				/Belum ada mata ujian terdaftar untuk filter saat ini/i,
			),
		).toBeTruthy();
	});

	it("harus menampilkan nilai dalam format kartu berdasarkan setiap mata pelajaran (bukan tabel) dan mendukung collapse/expand", async () => {
		const { container } = renderComponent();

		await waitFor(() => {
			expect(screen.getByText("Budi Santoso")).toBeTruthy();
			expect(screen.getByText("Dewi Lestari")).toBeTruthy();
		});

		// Pastikan tidak menggunakan elemen <table>
		expect(container.querySelector("table")).toBeNull();

		// Kartu Pemrograman Web berisi Budi, Siti, Ahmad dengan ringkasan progress 2 / 3 Dinilai (67%)
		const webCard = screen.getByRole("region", {
			name: "Kartu nilai mata pelajaran Pemrograman Web",
		});
		expect(within(webCard).getByText("Pemrograman Web")).toBeTruthy();
		expect(within(webCard).getByText("3 Peserta")).toBeTruthy();
		expect(within(webCard).getByText("2 / 3 Dinilai (67%)")).toBeTruthy();
		expect(within(webCard).getByText("Budi Santoso")).toBeTruthy();
		expect(within(webCard).getByText("Siti Rahma")).toBeTruthy();
		expect(within(webCard).getByText("Ahmad Dahlan")).toBeTruthy();
		expect(within(webCard).queryByText("Dewi Lestari")).toBeNull();

		// Kartu Struktur Data berisi Dewi Lestari dengan ringkasan progress 0 / 1 Dinilai (0%)
		const sdCard = screen.getByRole("region", {
			name: "Kartu nilai mata pelajaran Struktur Data",
		});
		expect(within(sdCard).getByText("Struktur Data")).toBeTruthy();
		expect(within(sdCard).getByText("1 Peserta")).toBeTruthy();
		expect(within(sdCard).getByText("0 / 1 Dinilai (0%)")).toBeTruthy();
		expect(within(sdCard).getByText("Dewi Lestari")).toBeTruthy();
		expect(within(sdCard).queryByText("Budi Santoso")).toBeNull();

		// Uji toggle collapse/expand pada kartu Pemrograman Web
		const collapseBtn = within(webCard).getByRole("button", {
			name: "Sembunyikan daftar nilai Pemrograman Web",
		});
		fireEvent.click(collapseBtn);
		expect(within(webCard).queryByText("Budi Santoso")).toBeNull();

		const expandBtn = within(webCard).getByRole("button", {
			name: "Tampilkan daftar nilai Pemrograman Web",
		});
		fireEvent.click(expandBtn);
		expect(within(webCard).getByText("Budi Santoso")).toBeTruthy();
	});
});
