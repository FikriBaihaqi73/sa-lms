import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api";
import { getStudentsOptionsApi } from "./study-results";

vi.mock("@/lib/api", () => ({
	apiFetch: vi.fn(),
}));

const mockedApiFetch = vi.mocked(apiFetch);

describe("getStudentsOptionsApi", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("parses the nested students response", async () => {
		mockedApiFetch.mockResolvedValue({
			data: {
				data: [
					{
						id: "student-1",
						studentNumber: "2026001",
						profile: { fullName: "Ahmad Dahlan" },
					},
				],
				meta: { totalPages: 1 },
			},
		} as never);

		await expect(getStudentsOptionsApi()).resolves.toEqual([
			{
				id: "student-1",
				studentNumber: "2026001",
				fullName: "Ahmad Dahlan (2026001)",
			},
		]);
	});

	it("parses the direct array response", async () => {
		mockedApiFetch.mockResolvedValue({
			data: [
				{
					id: "student-1",
					studentNumber: "2026001",
					profile: { fullName: "Ahmad Dahlan" },
				},
			],
			meta: { totalPages: 1 },
		} as never);

		await expect(getStudentsOptionsApi()).resolves.toHaveLength(1);
	});

	it("loads and combines all pages with a safe page limit", async () => {
		mockedApiFetch.mockImplementation(async (path) => {
			const page = new URL(`http://localhost${path}`).searchParams.get("page");
			return {
				data: {
					data: [
						{
							id: `student-${page}`,
							studentNumber: `NIS-${page}`,
							profile: { fullName: `Siswa ${page}` },
						},
					],
					meta: { totalPages: 3 },
				},
			};
		});

		const options = await getStudentsOptionsApi();

		expect(mockedApiFetch.mock.calls.map(([path]) => path)).toEqual([
			"/students?page=1&limit=100",
			"/students?page=2&limit=100",
			"/students?page=3&limit=100",
		]);
		expect(options).toHaveLength(3);
	});

	it("propagates errors instead of silently returning an empty list", async () => {
		const error = new Error("Gagal memuat siswa");
		mockedApiFetch.mockRejectedValue(error);

		await expect(getStudentsOptionsApi()).rejects.toBe(error);
	});

	it("uses safe labels when profile or student number is missing", async () => {
		mockedApiFetch.mockResolvedValue({
			data: [
				{ id: "student-1", studentNumber: "2026001", profile: null },
				{ id: "student-2", studentNumber: null, profile: { fullName: "Siswa" } },
			],
			meta: { totalPages: 1 },
		} as never);

		await expect(getStudentsOptionsApi()).resolves.toEqual([
			expect.objectContaining({ fullName: "Tanpa nama (2026001)" }),
			expect.objectContaining({ fullName: "Siswa tanpa data" }),
		]);
	});
});
