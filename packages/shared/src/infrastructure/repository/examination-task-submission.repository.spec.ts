import { describe, expect, it, vi } from "vitest";
import type { ExaminationTaskQuestionEntity } from "#entities/examination-task.entity";
import type { PrismaClient } from "#generated/client";
import { ExaminationTaskSubmissionRepository } from "./examination-task-submission.repository";

const sampleQuestions: ExaminationTaskQuestionEntity[] = [
  {
    id: "q-mc",
    questionType: "multiple_choice",
    prompt: "2 + 2 = ?",
    description: null,
    isRequired: true,
    allowOther: false,
    points: 20,
    sortOrder: 0,
    options: [
      { id: "opt-4", label: "4", isCorrect: true, sortOrder: 0 },
      { id: "opt-5", label: "5", isCorrect: false, sortOrder: 1 },
    ],
  },
  {
    id: "q-essay",
    questionType: "paragraph",
    prompt: "Jelaskan teorema Pythagoras.",
    description: null,
    isRequired: true,
    allowOther: false,
    points: 80,
    sortOrder: 1,
    options: [],
  },
];

function createPrismaMock() {
  const prisma = {
    examinationTaskSubmissions: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      count: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    examinationTaskAnswers: {
      findMany: vi.fn(),
      createMany: vi.fn(),
      deleteMany: vi.fn(),
      update: vi.fn(),
    },
    examinations: {
      findFirst: vi.fn(),
    },
    examinationScores: {
      upsert: vi.fn(),
    },
    $transaction: vi.fn(),
  } as unknown as PrismaClient;

  vi.mocked(prisma.$transaction).mockImplementation(async (callback) =>
    callback(prisma as never),
  );
  return prisma;
}

describe("ExaminationTaskSubmissionRepository", () => {
  it("auto-grades choice questions and marks submission pending_manual_grading when essay exists", async () => {
    const prisma = createPrismaMock();
    vi.mocked(prisma.examinationTaskSubmissions.findUnique).mockResolvedValue(
      null,
    );
    vi.mocked(prisma.examinationTaskSubmissions.create).mockResolvedValue({
      id: "sub-1",
    } as never);
    vi.mocked(
      prisma.examinationTaskSubmissions.findUniqueOrThrow,
    ).mockResolvedValue({
      id: "sub-1",
      examinationTaskId: "task-1",
      studentId: "student-1",
      status: "pending_manual_grading",
      autoScore: 20,
      manualScore: 0,
      totalScore: 20,
      maxScore: 100,
      percentageScore: 20,
      submittedAt: new Date(),
      gradedAt: null,
      gradedBy: null,
      feedback: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      student: {
        id: "student-1",
        studentNumber: "S001",
        profile: { fullName: "Budi" },
      },
      grader: null,
      _count: { answers: 1 },
      answers: [],
    } as never);

    const repo = new ExaminationTaskSubmissionRepository(prisma);
    const result = await repo.submitAndAutoGrade({
      examinationTaskId: "task-1",
      studentId: "student-1",
      questions: sampleQuestions,
      answers: [
        { questionId: "q-mc", selectedOptionIds: ["opt-4"] },
        { questionId: "q-essay", textAnswer: "a^2 + b^2 = c^2" },
      ],
    });

    expect(result.status).toBe("pending_manual_grading");
    expect(result.autoScore).toBe(20);
    expect(prisma.examinationTaskAnswers.createMany).toHaveBeenCalledTimes(1);
  });

  it("validates essay points bounds during manual grading", async () => {
    const prisma = createPrismaMock();
    vi.mocked(prisma.examinationTaskAnswers.findMany).mockResolvedValue([
      {
        id: "ans-essay",
        questionId: "q-essay",
        requiresManualGrading: true,
        question: { points: 80 },
      },
    ] as never);

    const repo = new ExaminationTaskSubmissionRepository(prisma);
    await expect(
      repo.gradeManualAnswers({
        submissionId: "sub-1",
        gradedBy: "teacher-1",
        grades: [{ questionId: "q-essay", earnedPoints: 95 }],
      }),
    ).rejects.toThrow("Poin esai harus berada di antara 0 dan 80.");
  });

  it("accumulates auto + manual essay points and marks submission graded when all essays are graded", async () => {
    const prisma = createPrismaMock();
    vi.mocked(prisma.examinationTaskAnswers.findMany)
      .mockResolvedValueOnce([
        {
          id: "ans-essay",
          questionId: "q-essay",
          requiresManualGrading: true,
          question: { points: 80 },
        },
      ] as never)
      .mockResolvedValueOnce([
        {
          earnedPoints: 20,
          requiresManualGrading: false,
          isManuallyGraded: false,
          question: { points: 20 },
        },
        {
          earnedPoints: 70,
          requiresManualGrading: true,
          isManuallyGraded: true,
          question: { points: 80 },
        },
      ] as never);

    vi.mocked(prisma.examinationTaskSubmissions.update).mockResolvedValue({
      id: "sub-1",
      examinationTaskId: "task-1",
      studentId: "student-1",
      status: "graded",
      autoScore: 20,
      manualScore: 70,
      totalScore: 90,
      maxScore: 100,
      percentageScore: 90,
      submittedAt: new Date(),
      gradedAt: new Date(),
      gradedBy: "teacher-1",
      feedback: "Bagus",
      createdAt: new Date(),
      updatedAt: new Date(),
      student: {
        id: "student-1",
        studentNumber: "S001",
        profile: { fullName: "Budi" },
      },
      grader: null,
      _count: { answers: 0 },
      answers: [],
    } as never);

    const repo = new ExaminationTaskSubmissionRepository(prisma);
    const updated = await repo.gradeManualAnswers({
      submissionId: "sub-1",
      gradedBy: "teacher-1",
      grades: [{ questionId: "q-essay", earnedPoints: 70 }],
      feedback: "Bagus",
    });

    expect(updated.status).toBe("graded");
    expect(updated.totalScore).toBe(90);
    expect(prisma.examinationTaskSubmissions.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          autoScore: 20,
          manualScore: 70,
          totalScore: 90,
          maxScore: 100,
          percentageScore: 90,
          status: "graded",
        }),
      }),
    );
  });
});
