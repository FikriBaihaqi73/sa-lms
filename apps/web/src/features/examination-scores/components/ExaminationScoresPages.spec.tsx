// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExaminationScoresListPage } from "./ExaminationScoresListPage";
import { ExaminationParticipantsPage } from "./ExaminationParticipantsPage";

const navigate = vi.fn();

vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => navigate,
}));

vi.mock("../hooks/useExaminationScores", () => ({
	useAcademicYears: () => ({ data: [] }),
	useClasses: () => ({ data: [] }),
	useExaminationSummaries: () => ({ data: { data: [{ id: "exam-1", title: "Ujian Matematika", examinationDate: null, classSubject: { class: { id: "class-1", name: "X A" }, subject: { name: "Matematika" }, academic_year: null }, participantCount: 1, gradedCount: 0, ungradedCount: 1, averageScore: null, progressPercent: 0, progress: "empty" }], totalData: 1, totalPages: 1, currentPage: 1, perPage: 12 } }),
	useExaminationParticipants: () => ({ data: { data: { examination: { id: "exam-1", title: "Ujian Matematika", examinationDate: null, maximumScore: 100, classSubject: { class: { id: "class-1", name: "X A" }, subject: { name: "Matematika" }, academic_year: null } }, stats: { participantCount: 1, gradedCount: 0, ungradedCount: 1, averageScore: null }, participants: [{ studentId: "student-1", studentNumber: "001", fullName: "Siswa Satu", className: "X A", email: null, isClassMember: true, score: null }] }, totalData: 1, totalPages: 1, currentPage: 1, perPage: 12 } }),
	useExaminations: () => ({ data: [{ id: "exam-1", title: "Ujian Matematika", examinationDate: null, maximumScore: 100, classSubject: { class: { id: "class-1", name: "X A" }, subject: { name: "Matematika" }, academic_year: null } }] }),
	useAllExaminationScores: () => ({ data: [] }),
	useMultiClassStudents: () => ({ studentsByClassId: { "class-1": [] }, isLoading: false }),
	useGradesLookup: () => ({ data: [] }),
	useCreateScore: () => ({ mutateAsync: vi.fn(), isPending: false }),
	useUpdateScore: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

describe("Examination score split pages", () => {
	it("menampilkan daftar ujian pada Halaman 1", () => {
		render(<ExaminationScoresListPage />);
		expect(screen.getByText("Ujian Matematika")).toBeTruthy();
		expect(screen.getByRole("button", { name: /Lihat Peserta/i })).toBeTruthy();
	});

	it("menampilkan card peserta pada Halaman 2", () => {
		render(<ExaminationParticipantsPage examinationId="exam-1" />);
		expect(screen.getByText("Siswa Satu")).toBeTruthy();
		expect((screen.getByRole("button", { name: /Jawaban/i }) as HTMLButtonElement).disabled).toBe(false);
		expect((screen.getByRole("button", { name: /Hapus/i }) as HTMLButtonElement).disabled).toBe(true);
	});
});
