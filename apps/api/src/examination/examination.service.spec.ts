import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { ExaminationRepository } from "@repo/shared/infrastructure/repository/examination.repository";
import type {
  CreateExaminationDto,
  UpdateExaminationDto,
} from "@repo/shared/schemas/examination.schema";
import type { PrismaService } from "../prisma/prisma.service";
import { ExaminationService } from "./examination.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("ExaminationService", () => {
  const client = {
    profile: { findFirst: jest.fn() },
    classSubjects: { findFirst: jest.fn(), findMany: jest.fn() },
    examinationTypes: { findFirst: jest.fn() },
  };
  const repository = {
    create: jest.fn(),
    createManyForClassSubjects: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    stats: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };
  let service: ExaminationService;
  const user = { sub: "user-1" };
  const dto = {
    classSubjectId: "class-subject-1",
    title: "Ujian Tengah Semester",
  } as CreateExaminationDto;

  beforeEach(() => {
    jest.clearAllMocks();
    client.profile.findFirst.mockResolvedValue({
      institutionId: "institution-1",
    });
    client.classSubjects.findFirst.mockResolvedValue({ id: "class-subject-1" });
    client.examinationTypes.findFirst.mockResolvedValue({ id: "type-1" });
    service = new ExaminationService(
      { client } as unknown as PrismaService,
      repository as unknown as ExaminationRepository,
    );
  });

  it("uses the token subject as createdBy and scopes the relation", async () => {
    repository.create.mockResolvedValue({ id: "exam-1" });
    await service.create(dto, user);
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        createdBy: "user-1",
        classSubjectId: "class-subject-1",
      }),
    );
    expect(client.classSubjects.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          class: { institution_id: "institution-1" },
        }),
      }),
    );
  });

  it("bulk creates examinations for a specific academic year and all classes", async () => {
    client.classSubjects.findMany.mockResolvedValue([
      { id: "cs-1" },
      { id: "cs-2" },
    ]);
    repository.createManyForClassSubjects.mockResolvedValue({
      createdCount: 2,
      items: [{ id: "exam-1" }, { id: "exam-2" }],
    });

    const result = await service.create(
      {
        applyToAllClasses: true,
        academicYearId: "year-1",
        subjectId: "subject-1",
        title: "UTS Matematika",
      },
      user,
    );

    expect(client.classSubjects.findMany).toHaveBeenCalledWith({
      where: {
        deleted_at: null,
        subject_id: "subject-1",
        class: {
          institution_id: "institution-1",
          deleted_at: null,
          academic_year_id: "year-1",
        },
      },
      select: { id: true },
    });
    expect(repository.createManyForClassSubjects).toHaveBeenCalledWith(
      ["cs-1", "cs-2"],
      expect.objectContaining({
        createdBy: "user-1",
        title: "UTS Matematika",
      }),
    );
    expect(result).toEqual({
      createdCount: 2,
      items: [{ id: "exam-1" }, { id: "exam-2" }],
    });
  });

  it("bulk creates examinations across all active academic years when academicYearId is 'all'", async () => {
    client.classSubjects.findMany.mockResolvedValue([
      { id: "cs-1" },
      { id: "cs-2" },
      { id: "cs-3" },
    ]);
    repository.createManyForClassSubjects.mockResolvedValue({
      createdCount: 3,
      items: [{ id: "exam-1" }, { id: "exam-2" }, { id: "exam-3" }],
    });

    const result = await service.create(
      {
        applyToAllClasses: true,
        academicYearId: "all",
        subjectId: "subject-1",
        title: "UAS Olahraga",
      },
      user,
    );

    expect(client.classSubjects.findMany).toHaveBeenCalledWith({
      where: {
        deleted_at: null,
        subject_id: "subject-1",
        class: {
          institution_id: "institution-1",
          deleted_at: null,
          academic_year: { is_active: true, deleted_at: null },
        },
      },
      select: { id: true },
    });
    expect(result).toEqual(expect.objectContaining({ createdCount: 3 }));
  });

  it("throws BadRequestException when bulk create finds no classes with the subject", async () => {
    client.classSubjects.findMany.mockResolvedValue([]);

    await expect(
      service.create(
        {
          applyToAllClasses: true,
          academicYearId: "all",
          subjectId: "subject-1",
          title: "UAS Olahraga",
        },
        user,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.createManyForClassSubjects).not.toHaveBeenCalled();
  });

  it("rejects an admin without an institution", async () => {
    client.profile.findFirst.mockResolvedValue(null);
    await expect(service.create(dto, user)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("rejects a class subject from another institution", async () => {
    client.classSubjects.findFirst.mockResolvedValue(null);
    await expect(service.create(dto, user)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("rejects a missing examination type", async () => {
    client.examinationTypes.findFirst.mockResolvedValue(null);
    await expect(
      service.create({ ...dto, examinationTypeId: "type-1" }, user),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("passes query filters and institution scope to the repository", async () => {
    repository.findAll.mockResolvedValue({
      data: [],
      meta: { totalData: 0, totalPages: 0, currentPage: 1, perPage: 10 },
    });
    await service.findAll(
      {
        page: 1,
        limit: 10,
        search: "UTS",
        academicYearId: "year-1",
        activeAcademicYearsOnly: false,
        classId: "class-1",
        classSubjectId: "class-subject-1",
        subjectId: "subject-1",
        status: "upcoming",
        dateFrom: "2026-01-01T00:00:00.000Z",
      },
      user,
    );
    expect(repository.findAll).toHaveBeenCalledWith(
      1,
      10,
      expect.objectContaining({
        institutionId: "institution-1",
        academicYearId: "year-1",
        activeAcademicYearsOnly: false,
        classId: "class-1",
        classSubjectId: "class-subject-1",
        subjectId: "subject-1",
        status: "upcoming",
        dateFrom: expect.any(Date),
      }),
    );
  });

  it("maps unique errors to ConflictException", async () => {
    repository.create.mockRejectedValue({ code: "P2002" });
    await expect(service.create(dto, user)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it("rejects an examination outside the institution", async () => {
    repository.findById.mockResolvedValue(null);
    await expect(service.findById("exam-1", user)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("returns scoped statistics", async () => {
    repository.stats.mockResolvedValue({
      total: 1,
      upcoming: 1,
      completed: 0,
      withoutDate: 0,
    });
    await expect(service.stats(user)).resolves.toEqual({
      total: 1,
      upcoming: 1,
      completed: 0,
      withoutDate: 0,
    });
    expect(repository.stats).toHaveBeenCalledWith("institution-1");
  });

  it("uses the token subject as updatedBy", async () => {
    repository.findById.mockResolvedValue({
      classSubjectId: "class-subject-1",
    });
    repository.update.mockResolvedValue({ id: "exam-1" });
    await service.update(
      "exam-1",
      { title: "Ujian Akhir" } as UpdateExaminationDto,
      user,
    );
    expect(repository.update).toHaveBeenCalledWith(
      "exam-1",
      "institution-1",
      expect.objectContaining({ updatedBy: "user-1" }),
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
      service.create({ ...dto, ...invalid }, user),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.update("current", invalid, user),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.findAll({ page: 1, limit: 10, ...invalid }, user),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(client.examinationTypes.findFirst).toHaveBeenCalledTimes(3);
    expect(client.examinationTypes.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "foreign",
          institution_id: "institution-1",
          deleted_at: null,
        },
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
    await service.update("current", { examinationTypeId: null }, user);
    expect(client.examinationTypes.findFirst).not.toHaveBeenCalled();
    expect(repository.update).toHaveBeenCalledWith(
      "current",
      "institution-1",
      expect.objectContaining({ examinationTypeId: null }),
    );
  });
});
