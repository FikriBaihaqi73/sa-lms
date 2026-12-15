import { describe, expect, it } from "vitest";
import {
	buildExaminationTaskPayload,
	combineExaminationDateTime,
	examinationTaskFormSchema,
	splitExaminationDateTime,
	validateTaskFile,
} from "./form-utils";

describe("examination task form utilities", () => {
	it("keeps local midnight as the selected local date and time", () => {
		const iso = combineExaminationDateTime("2026-12-10", "00:00");
		expect(iso).toBeDefined();
		const parts = splitExaminationDateTime(iso);
		expect(parts).toEqual({ date: "2026-12-10", time: "00:00" });
	});

	it("returns no date when only one schedule part is provided", () => {
		expect(combineExaminationDateTime("2026-12-10", "")).toBeUndefined();
		expect(combineExaminationDateTime("", "08:00")).toBeUndefined();
	});

	it("validates title, duration, score, and schedule pairing", () => {
		expect(
			examinationTaskFormSchema.safeParse({
				title: "ab",
				isPublished: false,
			}).success,
		).toBe(false);
		expect(
			examinationTaskFormSchema.safeParse({
				title: "Tugas valid",
				durationMinutes: 0,
				maximumScore: 1001,
				isPublished: false,
			}).success,
		).toBe(false);
		expect(
			examinationTaskFormSchema.safeParse({
				title: "Tugas valid",
				scheduledDate: "2026-12-10",
				isPublished: false,
			}).success,
		).toBe(false);
	});

	it("preserves null optional values in the existing API payload", () => {
		expect(
			buildExaminationTaskPayload(
				{
					title: " Tugas valid ",
					examinationTypeId: "",
					instructions: "",
					scheduledDate: "",
					scheduledTime: "",
					durationMinutes: undefined,
					maximumScore: 0,
					isPublished: false,
				},
				null,
			),
		).toEqual({
			title: "Tugas valid",
			examinationTypeId: null,
			instructions: null,
			fileId: null,
			scheduledAt: null,
			durationMinutes: null,
			maximumScore: 0,
			isPublished: false,
		});
	});

	it("rejects unsupported and oversized files before upload", () => {
		expect(validateTaskFile(new File(["x"], "virus.exe"))).toContain(
			"Format berkas tidak didukung",
		);
		expect(
			validateTaskFile(
				new File([new Uint8Array(10 * 1024 * 1024 + 1)], "soal.pdf"),
			),
		).toContain("10 MB");
	});
});
