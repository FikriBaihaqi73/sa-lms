import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api";
import { formatClassSubjectLabel, getClassSubjectOptions } from "./modules";

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
}));

describe("module class subject options", () => {
  beforeEach(() => vi.clearAllMocks());

  it("loads and combines every class subject page", async () => {
    vi.mocked(apiFetch)
      .mockResolvedValueOnce({
        data: [
          {
            id: "cs-1",
            class: { id: "class-1", name: "X-A" },
            subject: { id: "subject-1", name: "Matematika" },
            academic_year: { id: "year-1", academic_year: "2025/2026" },
          },
        ],
        meta: { totalPages: 3 },
      })
      .mockResolvedValueOnce({ data: [], meta: { totalPages: 3 } })
      .mockResolvedValueOnce({
        data: [
          {
            id: "cs-3",
            class: { id: "class-3", name: "X-C" },
            subject: { id: "subject-3", name: "Biologi" },
            academic_year: { id: "year-3", academic_year: "2026/2027" },
          },
        ],
        meta: { totalPages: 3 },
      });

    await expect(getClassSubjectOptions()).resolves.toEqual([
      {
        id: "cs-1",
        label: "Matematika - X-A (2025/2026)",
        className: "X-A",
        subjectName: "Matematika",
        academicYear: "2025/2026",
      },
      {
        id: "cs-3",
        label: "Biologi - X-C (2026/2027)",
        className: "X-C",
        subjectName: "Biologi",
        academicYear: "2026/2027",
      },
    ]);
    expect(apiFetch).toHaveBeenNthCalledWith(
      3,
      "/class-subjects?page=3&limit=100",
    );
  });

  it("stops pagination at the safety limit", async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      data: [],
      meta: { totalPages: 1000 },
    });

    await getClassSubjectOptions();

    expect(apiFetch).toHaveBeenCalledTimes(50);
  });

  it("uses an informative fallback when a relation is missing", () => {
    expect(formatClassSubjectLabel({ subject: null })).toBe(
      "Mata pelajaran kelas tidak lengkap",
    );
  });
});
