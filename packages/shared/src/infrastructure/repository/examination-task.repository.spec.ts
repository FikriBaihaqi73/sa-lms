import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "#generated/client";
import { ExaminationTaskRepository } from "./examination-task.repository";

function createPrismaMock() {
  return {
    examinationTasks: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    examinationTaskQuestions: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
      create: vi.fn(),
    },
    examinationTaskQuestionOptions: {
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  } as unknown as PrismaClient;
}

const sampleTaskRow = {
  id: "task-1",
  examinationId: "exam-1",
  title: "Soal Praktik Web API",
  instructions: "Buat endpoint CRUD",
  fileId: "file-1",
  dueDate: new Date("2026-12-10T10:00:00.000Z"),
  maximumScore: { toString: () => "100" },
  isPublished: true,
  createdBy: "user-1",
  updatedBy: null,
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  deletedAt: null,
  file: {
    id: "file-1",
    originalName: "soal.pdf",
    fileName: "soal-123.pdf",
    filePath: "/uploads/soal-123.pdf",
    fileExtension: ".pdf",
    mimeType: "application/pdf",
    fileSize: BigInt(2048),
  },
  examination: {
    id: "exam-1",
    title: "UTS Web",
    examinationDate: null,
    classSubject: null,
  },
  _count: { questions: 0 },
};

describe("ExaminationTaskRepository", () => {
  function transactionMock(prisma: PrismaClient) {
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) =>
      callback(prisma as never),
    );
  }

  it("lists tasks with filters, pagination, stats, and normalizes BigInt/Decimal", async () => {
    const prisma = createPrismaMock();
    vi.mocked(prisma.examinationTasks.findMany).mockResolvedValue([
      sampleTaskRow as never,
    ]);
    vi.mocked(prisma.examinationTasks.count)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1);

    const repo = new ExaminationTaskRepository(prisma);
    const result = await repo.findAllByExamination("exam-1", "inst-1", {
      page: 1,
      limit: 10,
      search: "Praktik",
      isPublished: true,
      examinationTypeId: "type-1",
    });

    expect(prisma.examinationTasks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          examinationId: "exam-1",
          isPublished: true,
          examinationTypeId: "type-1",
          deletedAt: null,
        }),
      }),
    );
    expect(result.data[0]?.maximumScore).toBe(100);
    expect(result.data[0]?.file?.fileSize).toBe(2048);
    expect(result.stats).toEqual({ total: 3, published: 2, draft: 1 });
  });

  it("toggles publish status and soft deletes cleanly", async () => {
    const prisma = createPrismaMock();
    vi.mocked(prisma.examinationTasks.update).mockResolvedValue({
      ...sampleTaskRow,
      isPublished: false,
    } as never);

    const repo = new ExaminationTaskRepository(prisma);
    const toggled = await repo.togglePublish(
      "task-1",
      "inst-1",
      false,
      "user-1",
    );
    expect(toggled.isPublished).toBe(false);
    expect(prisma.examinationTasks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "task-1",
          deletedAt: null,
          examination: {
            deletedAt: null,
            classSubject: { class: { institution_id: "inst-1" } },
          },
        },
        data: {
          isPublished: false,
          updater: { connect: { id: "user-1" } },
        },
      }),
    );

    await repo.softDelete("task-1", "inst-1", "user-1");
    expect(prisma.examinationTasks.update).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          id: "task-1",
          deletedAt: null,
          examination: {
            deletedAt: null,
            classSubject: { class: { institution_id: "inst-1" } },
          },
        },
        data: expect.objectContaining({
          deletedAt: expect.any(Date),
          updater: { connect: { id: "user-1" } },
        }),
      }),
    );
  });

  it("creates a task with ordered questions and options in one transaction", async () => {
    const prisma = createPrismaMock();
    transactionMock(prisma);
    vi.mocked(prisma.examinationTasks.create).mockResolvedValue({
      ...sampleTaskRow,
      questions: [],
    } as never);

    const repo = new ExaminationTaskRepository(prisma);
    await repo.create({
      createdBy: "user-1",
      examinationId: "exam-1",
      title: "Tugas dengan soal",
      questions: [
        {
          questionType: "multiple_choice",
          prompt: "Pilih jawaban",
          points: 25,
          options: [
            { label: "A", isCorrect: true },
            { label: "B", isCorrect: false },
          ],
        },
      ],
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.examinationTasks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          maximumScore: 25,
          questions: {
            create: [
              expect.objectContaining({
                sortOrder: 0,
                points: 25,
                options: {
                  create: [
                    { label: "A", isCorrect: true, sortOrder: 0 },
                    { label: "B", isCorrect: false, sortOrder: 1 },
                  ],
                },
              }),
            ],
          },
        }),
      }),
    );
  });

  it("updates metadata without touching questions when questions is omitted", async () => {
    const prisma = createPrismaMock();
    transactionMock(prisma);
    vi.mocked(prisma.examinationTasks.update).mockResolvedValue(
      sampleTaskRow as never,
    );
    vi.mocked(prisma.examinationTasks.findUniqueOrThrow).mockResolvedValue(
      sampleTaskRow as never,
    );

    const repo = new ExaminationTaskRepository(prisma);
    await repo.update("task-1", "inst-1", { title: "Metadata saja" });

    expect(prisma.examinationTaskQuestions.findMany).not.toHaveBeenCalled();
    expect(prisma.examinationTaskQuestions.updateMany).not.toHaveBeenCalled();
    expect(
      prisma.examinationTaskQuestionOptions.updateMany,
    ).not.toHaveBeenCalled();
  });

  it("soft-deletes old questions and options before replacing them", async () => {
    const prisma = createPrismaMock();
    transactionMock(prisma);
    vi.mocked(prisma.examinationTasks.update).mockResolvedValue(
      sampleTaskRow as never,
    );
    vi.mocked(prisma.examinationTasks.findUniqueOrThrow).mockResolvedValue(
      sampleTaskRow as never,
    );
    vi.mocked(prisma.examinationTaskQuestions.findMany).mockResolvedValue([
      { id: "question-1" },
    ] as never);

    const repo = new ExaminationTaskRepository(prisma);
    await repo.update("task-1", "inst-1", {
      questions: [],
    });

    expect(
      prisma.examinationTaskQuestionOptions.updateMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { questionId: { in: ["question-1"] }, deletedAt: null },
        data: { deletedAt: expect.any(Date) },
      }),
    );
    expect(prisma.examinationTaskQuestions.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { examinationTaskId: "task-1", deletedAt: null },
        data: { deletedAt: expect.any(Date) },
      }),
    );
    expect(prisma.examinationTaskQuestions.create).not.toHaveBeenCalled();
  });
});
