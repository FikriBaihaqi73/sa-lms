import { afterEach, describe, expect, it, vi } from "vitest";
import { getExaminationTypeOptionsApi } from "@/features/examination-types/api/examination-types";
import { apiFetch } from "@/lib/api";
import { getExaminationTasksApi } from "./api";

vi.mock("@/lib/api", () => ({
	apiFetch: vi.fn(),
	ApiError: class ApiError extends Error {},
	config: { apiUrl: "http://localhost" },
}));

afterEach(() => vi.clearAllMocks());

describe("examination task API", () => {
	it("serializes examination type together with search and publication filters", async () => {
		vi.mocked(apiFetch).mockResolvedValue({
			data: { data: [], meta: {}, stats: {} },
		});

		await getExaminationTasksApi("exam-1", {
			search: "praktik",
			isPublished: "false",
			examinationTypeId: "type-1",
		});

		const path = vi.mocked(apiFetch).mock.calls[0]?.[0] as string;
		expect(path).toContain("search=praktik");
		expect(path).toContain("isPublished=false");
		expect(path).toContain("examinationTypeId=type-1");
	});

	it("does not serialize an empty examination type", async () => {
		vi.mocked(apiFetch).mockResolvedValue({
			data: { data: [], meta: {}, stats: {} },
		});

		await getExaminationTasksApi("exam-1", { examinationTypeId: "" });

		const path = vi.mocked(apiFetch).mock.calls[0]?.[0] as string;
		expect(path).not.toContain("examinationTypeId");
	});

	it("loads all examination type option pages", async () => {
		vi.mocked(apiFetch)
			.mockResolvedValueOnce({
				data: [{ id: "type-1", name: "UTS" }],
				meta: { totalPages: 2 },
			})
			.mockResolvedValueOnce({
				data: [{ id: "type-2", name: "UAS" }],
				meta: { totalPages: 2 },
			});

		await expect(getExaminationTypeOptionsApi()).resolves.toEqual([
			{ id: "type-1", name: "UTS" },
			{ id: "type-2", name: "UAS" },
		]);
		expect(vi.mocked(apiFetch)).toHaveBeenCalledTimes(2);
		expect(vi.mocked(apiFetch)).toHaveBeenNthCalledWith(
			2,
			"/examination-types?page=2&limit=100",
		);
	});
});
