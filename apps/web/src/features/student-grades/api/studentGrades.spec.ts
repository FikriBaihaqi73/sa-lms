import { describe, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api";
import {
	autoCalculateStudentGradesApi,
	getAllStudentGradeClassSubjectsApi,
	getAllStudentGradeStudentsApi,
	getStudentGradesApi,
} from "./studentGrades";

vi.mock("@/lib/api", () => ({ apiFetch: vi.fn() }));
describe("student grade API", () => {
	it("serializes supported filters without institutionId", async () => {
		vi.mocked(apiFetch).mockResolvedValue({
			data: {
				data: [],
				meta: { totalData: 0, totalPages: 0, currentPage: 1, perPage: 10 },
			},
		});
		await getStudentGradesApi({
			page: 2,
			limit: 25,
			search: "Siswa",
			classSubjectId: "cs",
			academicYearId: "ay",
		});
		expect(vi.mocked(apiFetch)).toHaveBeenCalledWith(
			"/student-grades?page=2&limit=25&search=Siswa&classSubjectId=cs&academicYearId=ay",
		);
	});
	it("normalizes rows and meta returned at the response root", async () => {
		vi.mocked(apiFetch).mockResolvedValue({
			data: [{ id: "grade-1" }],
			meta: { totalData: 1, totalPages: 1, currentPage: 1, perPage: 10 },
		});
		const result = await getStudentGradesApi();
		expect(result.data[0]?.id).toBe("grade-1");
		expect(result.meta.totalData).toBe(1);
	});
	it("loads every class-subject page and keeps the expected label metadata", async () => {
		vi.mocked(apiFetch)
			.mockResolvedValueOnce({
				data: [
					{
						id: "cs-1",
						class_id: "class-1",
						academic_year_id: "ay-1",
						subject: { name: "Matematika" },
						class: { name: "X IPA" },
						academic_year: { academic_year: "2026/2027" },
					},
				],
				meta: { totalPages: 3 },
			})
			.mockResolvedValueOnce({
				data: [
					{
						id: "cs-2",
						class_id: "class-2",
						academic_year_id: "ay-1",
						subject: { name: "Fisika" },
						class: { name: "X IPS" },
						academic_year: { academic_year: "2026/2027" },
					},
				],
				meta: { totalPages: 3 },
			})
			.mockResolvedValueOnce({
				data: [
					{
						id: "cs-3",
						class_id: "class-3",
						academic_year_id: "ay-2",
						subject: { name: "Kimia" },
						class: { name: "XI IPA" },
						academic_year: { academic_year: "2027/2028" },
					},
				],
				meta: { totalPages: 3 },
			});
		const result = await getAllStudentGradeClassSubjectsApi();
		expect(apiFetch).toHaveBeenCalledTimes(3);
		expect(result.map((item) => item.label)).toEqual([
			"Matematika - X IPA (2026/2027)",
			"Fisika - X IPS (2026/2027)",
			"Kimia - XI IPA (2027/2028)",
		]);
	});
	it("loads every class-student page for the selected class", async () => {
		vi.mocked(apiFetch)
			.mockResolvedValueOnce({
				data: [
					{
						student: {
							id: "student-1",
							studentNumber: "001",
							profile: { fullName: "A" },
						},
					},
				],
				meta: { totalPages: 3 },
			})
			.mockResolvedValueOnce({
				data: [
					{
						student: {
							id: "student-2",
							studentNumber: "002",
							profile: { fullName: "B" },
						},
					},
				],
				meta: { totalPages: 3 },
			})
			.mockResolvedValueOnce({
				data: [
					{
						student: {
							id: "student-3",
							studentNumber: "003",
							profile: { fullName: "C" },
						},
					},
				],
				meta: { totalPages: 3 },
			});
		const result = await getAllStudentGradeStudentsApi("class-1");
		expect(apiFetch).toHaveBeenCalledTimes(3);
		expect(apiFetch).toHaveBeenNthCalledWith(
			1,
			"/class-students?page=1&limit=100&classId=class-1",
		);
		expect(result.map((item) => item.label)).toEqual([
			"A (001)",
			"B (002)",
			"C (003)",
		]);
	});
	it("calls POST /student-grades/auto-calculate with payload", async () => {
		vi.mocked(apiFetch).mockResolvedValue({
			data: { processedCount: 2, items: [] },
		});
		const result = await autoCalculateStudentGradesApi({
			classSubjectId: "cs-1",
			dryRun: true,
		});
		expect(apiFetch).toHaveBeenCalledWith("/student-grades/auto-calculate", {
			method: "POST",
			body: JSON.stringify({ classSubjectId: "cs-1", dryRun: true }),
		});
		expect(result.processedCount).toBe(2);
	});
});
