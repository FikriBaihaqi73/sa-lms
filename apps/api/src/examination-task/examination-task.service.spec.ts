import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { ExaminationTaskRepository } from "@repo/shared/infrastructure/repository/examination-task.repository";
import type { CreateExaminationTaskDto } from "@repo/shared/schemas/examination-task.schema";
import type { PrismaService } from "../prisma/prisma.service";
import { ExaminationTaskService } from "./examination-task.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("ExaminationTaskService", () => {
  const client = {
    profile: { findFirst: jest.fn() },
    examinations: { findFirst: jest.fn() },
    files: { findFirst: jest.fn() },
    examinationTypes: { findFirst: jest.fn() },
  };
  const repository = {
    findAllByExamination: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    togglePublish: jest.fn(),
    softDelete: jest.fn(),
  };
  let service: ExaminationTaskService;
  const user = { sub: "user-1" };

  beforeEach(() => {
    jest.clearAllMocks();
    client.profile.findFirst.mockResolvedValue({
      institutionId: "inst-1",
    });
    client.examinations.findFirst.mockResolvedValue({ id: "exam-1" });
    client.files.findFirst.mockResolvedValue({ id: "file-1" });
    client.examinationTypes.findFirst.mockResolvedValue({ id: "type-1" });
    service = new ExaminationTaskService(
      { client } as unknown as PrismaService,
      repository as unknown as ExaminationTaskRepository,
    );
  });

  it("validates institution ownership and creates a task with execution fields and fileId", async () => {
    repository.create.mockResolvedValue({ id: "task-1" });
    const dto: CreateExaminationTaskDto = {
      title: "Soal Praktik Web API",
      examinationTypeId: "type-1",
      instructions: "Kerjakan sesuai petunjuk",
      fileId: "file-1",
      scheduledAt: "2026-12-10T08:00:00.000Z",
      durationMinutes: 90,
      maximumScore: 100,
      isPublished: false,
    };
    await service.create("exam-1", dto, user);
    expect(client.examinations.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: "exam-1",
          classSubject: { class: { institution_id: "inst-1" } },
        }),
      }),
    );
    expect(client.examinationTypes.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "type-1", institution_id: "inst-1", deleted_at: null },
      }),
    );
    expect(client.files.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "file-1", deletedAt: null } }),
    );
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        createdBy: "user-1",
        examinationId: "exam-1",
        examinationTypeId: "type-1",
        title: "Soal Praktik Web API",
        fileId: "file-1",
        durationMinutes: 90,
        maximumScore: 100,
        isPublished: false,
      }),
    );
  });

  it("rejects admin without institution", async () => {
    client.profile.findFirst.mockResolvedValue(null);
    await expect(service.findAll("exam-1", {}, user)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("forwards the examination type filter with the other list filters", async () => {
    repository.findAllByExamination.mockResolvedValue({
      data: [],
      meta: { totalData: 0, totalPages: 0, currentPage: 1, perPage: 10 },
      stats: { total: 0, published: 0, draft: 0 },
    });

    await service.findAll(
      "exam-1",
      {
        page: 1,
        limit: 10,
        search: "praktik",
        isPublished: true,
        examinationTypeId: "type-1",
      },
      user,
    );

    expect(repository.findAllByExamination).toHaveBeenCalledWith(
      "exam-1",
      "inst-1",
      {
        page: 1,
        limit: 10,
        search: "praktik",
        isPublished: true,
        examinationTypeId: "type-1",
      },
    );
  });

  it("rejects missing examination or missing file", async () => {
    client.examinations.findFirst.mockResolvedValue(null);
    await expect(service.findAll("exam-1", {}, user)).rejects.toBeInstanceOf(
      NotFoundException,
    );

    client.examinations.findFirst.mockResolvedValue({ id: "exam-1" });
    client.files.findFirst.mockResolvedValue(null);
    await expect(
      service.create(
        "exam-1",
        { title: "Soal", fileId: "missing-file", isPublished: false },
        user,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("forwards structured questions while preserving their request order", async () => {
    repository.create.mockResolvedValue({ id: "task-1" });
    await service.create(
      "exam-1",
      {
        title: "Tugas pilihan",
        isPublished: false,
        questions: [
          {
            questionType: "multiple_choice",
            prompt: "Pilih jawaban",
            isRequired: false,
            allowOther: false,
            options: [{ label: "A" }, { label: "B" }],
          },
          {
            questionType: "paragraph",
            prompt: "Jelaskan alasanmu",
            isRequired: true,
            allowOther: false,
          },
        ],
      },
      user,
    );

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        questions: [
          expect.objectContaining({ questionType: "multiple_choice" }),
          expect.objectContaining({ questionType: "paragraph" }),
        ],
      }),
    );
  });

  it("toggles publish and soft deletes existing task", async () => {
    repository.findById.mockResolvedValue({ id: "task-1" });
    repository.togglePublish.mockResolvedValue({
      id: "task-1",
      isPublished: true,
    });
    await service.togglePublish("exam-1", "task-1", true, user);
    expect(repository.togglePublish).toHaveBeenCalledWith(
      "task-1",
      "inst-1",
      true,
      "user-1",
    );

    repository.softDelete.mockResolvedValue({ id: "task-1" });
    await service.softDelete("exam-1", "task-1", user);
    expect(repository.softDelete).toHaveBeenCalledWith(
      "task-1",
      "inst-1",
      "user-1",
    );
  });

  it("rejects foreign or deleted types on create, update and list", async () => {
    client.examinationTypes.findFirst.mockResolvedValue(null);
    repository.findById.mockResolvedValue({
      id: "current",
      classSubjectId: "cs",
    });
    const invalid = { examinationTypeId: "foreign" };
    await expect(
      service.create(
        "exam-1",
        { title: "Task", isPublished: false, ...invalid },
        user,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.update("exam-1", "current", invalid, user),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.findAll("exam-1", { page: 1, limit: 10, ...invalid }, user),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(client.examinationTypes.findFirst).toHaveBeenCalledTimes(3);
    expect(client.examinationTypes.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "foreign", institution_id: "inst-1", deleted_at: null },
      }),
    );
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });
  it("clears the optional type without inheriting or looking it up", async () => {
    repository.findById.mockResolvedValue({
      id: "current",
      classSubjectId: "cs",
    });
    await service.update(
      "exam-1",
      "current",
      { examinationTypeId: null },
      user,
    );
    expect(client.examinationTypes.findFirst).not.toHaveBeenCalled();
    expect(repository.update).toHaveBeenCalledWith(
      "current",
      "inst-1",
      expect.objectContaining({ examinationTypeId: null }),
    );
  });
});
