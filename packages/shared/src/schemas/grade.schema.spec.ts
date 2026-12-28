import { CreateGradeSchema, UpdateGradeSchema } from "./grade.schema";

describe("grade schemas", () => {
  it("rejects a minimum score greater than the maximum score", () => {
    const result = CreateGradeSchema.safeParse({
      grade: "A",
      minimumScore: 90,
      maximumScore: 80,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        path: ["minimumScore"],
        message: "Skor minimum tidak boleh lebih besar dari skor maksimum.",
      });
    }
  });

  it("applies the same check to update payloads without requiring both fields", () => {
    expect(UpdateGradeSchema.safeParse({ minimumScore: 90 }).success).toBe(true);
    expect(
      UpdateGradeSchema.safeParse({ minimumScore: 90, maximumScore: 80 }).success,
    ).toBe(false);
  });
});
