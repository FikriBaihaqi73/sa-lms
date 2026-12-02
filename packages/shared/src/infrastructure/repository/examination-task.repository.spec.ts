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
    },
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
};

describe("ExaminationTaskRepository", () => {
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
    });

    expect(prisma.examinationTasks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          examinationId: "exam-1",
          isPublished: true,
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
    const toggled = await repo.togglePublish("task-1", false, "user-1");
    expect(toggled.isPublished).toBe(false);
    expect(prisma.examinationTasks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "task-1" },
        data: { isPublished: false, updatedBy: "user-1" },
      }),
    );

    await repo.softDelete("task-1", "user-1");
    expect(prisma.examinationTasks.update).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { id: "task-1" },
        data: expect.objectContaining({
          deletedAt: expect.any(Date),
          updatedBy: "user-1",
        }),
      }),
    );
  });
});
