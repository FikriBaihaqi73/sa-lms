import { describe, expect, it } from "vitest";
import type { ExaminationTaskQuestionEntity } from "#entities/examination-task.entity";
import { gradeExaminationTask } from "./examination-task-grader";

const sampleQuestions: ExaminationTaskQuestionEntity[] = [
  {
    id: "q-mc",
    questionType: "multiple_choice",
    prompt: "Ibu kota Indonesia?",
    description: null,
    isRequired: true,
    allowOther: false,
    points: 20,
    sortOrder: 0,
    options: [
      { id: "opt-1", label: "Jakarta", isCorrect: true, sortOrder: 0 },
      { id: "opt-2", label: "Bandung", isCorrect: false, sortOrder: 1 },
    ],
  },
  {
    id: "q-cb",
    questionType: "checkbox",
    prompt: "Bilangan prima?",
    description: null,
    isRequired: true,
    allowOther: false,
    points: 30,
    sortOrder: 1,
    options: [
      { id: "opt-cb-1", label: "2", isCorrect: true, sortOrder: 0 },
      { id: "opt-cb-2", label: "3", isCorrect: true, sortOrder: 1 },
      { id: "opt-cb-3", label: "4", isCorrect: false, sortOrder: 2 },
    ],
  },
  {
    id: "q-essay",
    questionType: "paragraph",
    prompt: "Jelaskan proses fotosintesis.",
    description: null,
    isRequired: false,
    allowOther: false,
    points: 50,
    sortOrder: 2,
    options: [],
  },
];

describe("gradeExaminationTask", () => {
  it("accumulates points for correct multiple_choice and checkbox answers and flags text questions for manual grading", () => {
    const result = gradeExaminationTask(sampleQuestions, [
      { questionId: "q-mc", selectedOptionIds: ["opt-1"] },
      { questionId: "q-cb", selectedOptionIds: ["opt-cb-2", "opt-cb-1"] },
      {
        questionId: "q-essay",
        textAnswer: "Tumbuhan mengubah cahaya menjadi energi",
      },
    ]);

    expect(result.earnedPoints).toBe(50);
    expect(result.totalPoints).toBe(100);
    expect(result.percentageScore).toBe(50);
    expect(result.correctCount).toBe(2);
    expect(result.autoGradableCount).toBe(2);
    expect(result.manualGradingCount).toBe(1);
    expect(result.questionResults[0]).toMatchObject({
      questionId: "q-mc",
      isCorrect: true,
      earnedPoints: 20,
      hasAnswerKey: true,
    });
    expect(result.questionResults[2]).toMatchObject({
      questionId: "q-essay",
      isCorrect: null,
      earnedPoints: 0,
      requiresManualGrading: true,
    });
  });

  it("requires exact match for checkbox answers (partial or extra selection scores 0)", () => {
    const partial = gradeExaminationTask(sampleQuestions, [
      { questionId: "q-mc", selectedOptionIds: ["opt-1"] },
      { questionId: "q-cb", selectedOptionIds: ["opt-cb-1"] },
    ]);
    expect(partial.earnedPoints).toBe(20);
    expect(partial.questionResults[1]?.isCorrect).toBe(false);

    const extra = gradeExaminationTask(sampleQuestions, [
      {
        questionId: "q-cb",
        selectedOptionIds: ["opt-cb-1", "opt-cb-2", "opt-cb-3"],
      },
    ]);
    expect(extra.earnedPoints).toBe(0);
    expect(extra.questionResults[1]?.isCorrect).toBe(false);
  });

  it("handles questions without an answer key and zero-point tasks safely", () => {
    const unkeyed: ExaminationTaskQuestionEntity[] = [
      {
        ...sampleQuestions[0],
        points: 0,
        options: [
          { id: "opt-1", label: "A", isCorrect: false, sortOrder: 0 },
          { id: "opt-2", label: "B", isCorrect: false, sortOrder: 1 },
        ],
      },
    ];
    const result = gradeExaminationTask(unkeyed, [
      { questionId: "q-mc", selectedOptionIds: ["opt-1"] },
    ]);
    expect(result.earnedPoints).toBe(0);
    expect(result.totalPoints).toBe(0);
    expect(result.percentageScore).toBe(0);
    expect(result.questionResults[0]?.hasAnswerKey).toBe(false);
    expect(result.questionResults[0]?.isCorrect).toBe(false);
  });
});
