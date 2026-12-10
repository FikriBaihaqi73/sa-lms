import { describe, expect, it } from "vitest";
import {
  createExaminationTaskSchema,
  examinationTaskQuestionSchema,
} from "./examination-task.schema";

const baseQuestion = {
  prompt: "Apa ibu kota Indonesia?",
  isRequired: true,
};

describe("examination task question schema", () => {
  it("accepts a multiple choice question with two options", () => {
    expect(
      examinationTaskQuestionSchema.safeParse({
        ...baseQuestion,
        questionType: "multiple_choice",
        options: [{ label: "Jakarta" }, { label: "Bandung" }],
      }).success,
    ).toBe(true);
  });

  it("rejects too few choices, duplicates, and options on text questions", () => {
    expect(
      examinationTaskQuestionSchema.safeParse({
        ...baseQuestion,
        questionType: "multiple_choice",
        options: [{ label: "Jakarta" }],
      }).success,
    ).toBe(false);
    expect(
      examinationTaskQuestionSchema.safeParse({
        ...baseQuestion,
        questionType: "checkbox",
        options: [{ label: "Benar" }, { label: " benar " }],
      }).success,
    ).toBe(false);
    expect(
      examinationTaskQuestionSchema.safeParse({
        ...baseQuestion,
        questionType: "short_answer",
        allowOther: true,
        options: [{ label: "Tidak boleh" }],
      }).success,
    ).toBe(false);
  });

  it("keeps legacy task payloads valid without questions", () => {
    expect(
      createExaminationTaskSchema.safeParse({
        title: "Tugas lama",
        isPublished: false,
      }).success,
    ).toBe(true);
  });

  it("limits the number of questions and options", () => {
    const question = {
      ...baseQuestion,
      questionType: "paragraph" as const,
    };
    expect(
      createExaminationTaskSchema.safeParse({
        title: "Tugas terlalu panjang",
        isPublished: false,
        questions: Array.from({ length: 101 }, () => question),
      }).success,
    ).toBe(false);
    expect(
      examinationTaskQuestionSchema.safeParse({
        ...baseQuestion,
        questionType: "multiple_choice",
        options: Array.from({ length: 21 }, (_, index) => ({
          label: `Pilihan ${index}`,
        })),
      }).success,
    ).toBe(false);
  });
});
