import { describe, expect, it } from "vitest";
import { examinationFormSchema } from "./examinationSchema";

describe("examinationFormSchema", () => {
	it("requires class subject and title with Indonesian messages", () => {
		const result = examinationFormSchema.safeParse({
			classSubjectId: "",
			title: "",
		});
		expect(result.success).toBe(false);
		if (!result.success)
			expect(result.error.issues.map((issue) => issue.message)).toEqual(
				expect.arrayContaining([
					"Mata pelajaran kelas wajib dipilih.",
					"Judul ujian wajib diisi.",
				]),
			);
	});

	it("accepts minimal parent examination payload without execution fields", () => {
		const result = examinationFormSchema.safeParse({
			classSubjectId: "11111111-1111-4111-8111-111111111111",
			title: "UTS Web Developer Semester 1",
			description: "Wadah ujian semester 1",
		});
		expect(result.success).toBe(true);
	});
});
