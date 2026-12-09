import { ConflictException, NotFoundException } from "@nestjs/common";
import { GradeRepository } from "@repo/shared/infrastructure/repository/grades.repository";
import type {
  CreateGradeDto,
  UpdateGradeDto,
} from "@repo/shared/schemas/grade.schema";
import type { PrismaService } from "../prisma/prisma.service";
import { GradeService } from "./grades.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("GradeService", () => {
  let service: GradeService;

  beforeEach(() => {
    service = new GradeService({} as PrismaService);
    jest
      .spyOn(GradeRepository.prototype, "findDeletedByGrade")
      .mockResolvedValue(null);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns all grades", async () => {
    const grades = [{ id: "grade-id" }];
    jest
      .spyOn(GradeRepository.prototype, "findAll")
      .mockResolvedValue(grades as never);

    await expect(service.findAll()).resolves.toBe(grades);
  });

  it("rejects a missing grade", async () => {
    jest.spyOn(GradeRepository.prototype, "findById").mockResolvedValue(null);

    await expect(service.findOne("missing-id")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("rejects duplicate grades on create and update", async () => {
    jest
      .spyOn(GradeRepository.prototype, "findByGrade")
      .mockResolvedValue({ id: "existing-id" } as never);

    await expect(
      service.create({ grade: "A" } as CreateGradeDto),
    ).rejects.toBeInstanceOf(ConflictException);

    jest
      .spyOn(GradeRepository.prototype, "findById")
      .mockResolvedValue({ id: "grade-id" } as never);
    await expect(
      service.update("grade-id", { grade: "A" } as UpdateGradeDto),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("updates and soft-deletes a grade", async () => {
    jest
      .spyOn(GradeRepository.prototype, "findById")
      .mockResolvedValue({ id: "grade-id" } as never);
    const update = jest
      .spyOn(GradeRepository.prototype, "update")
      .mockResolvedValue({ id: "grade-id" } as never);
    const remove = jest
      .spyOn(GradeRepository.prototype, "delete")
      .mockResolvedValue({ id: "grade-id" } as never);

    await service.update("grade-id", {
      minimumScore: 75,
    } as UpdateGradeDto);
    await expect(service.remove("grade-id")).resolves.toEqual({
      success: true,
      id: "grade-id",
    });

    expect(update).toHaveBeenCalledWith("grade-id", { minimumScore: 75 });
    expect(remove).toHaveBeenCalledWith("grade-id");
  });

  it("rejects overlapping ranges, including inclusive boundary contact", async () => {
    jest.spyOn(GradeRepository.prototype, "findByGrade").mockResolvedValue(null);
    jest
      .spyOn(GradeRepository.prototype, "findOverlapping")
      .mockResolvedValue({
        id: "other-id",
        grade: "B",
        minimumScore: 85,
        maximumScore: 100,
      } as never);

    await expect(
      service.create({ grade: "A", minimumScore: 95, maximumScore: 100 } as CreateGradeDto),
    ).rejects.toThrow("bertabrakan");
    await expect(
      service.create({ grade: "C", minimumScore: 100, maximumScore: 100 } as CreateGradeDto),
    ).rejects.toThrow("tumpang tindih");
  });

  it("accepts a one-point range and does not check incomplete nullable ranges", async () => {
    const overlap = jest
      .spyOn(GradeRepository.prototype, "findOverlapping")
      .mockResolvedValue(null);
    jest.spyOn(GradeRepository.prototype, "findByGrade").mockResolvedValue(null);
    const create = jest
      .spyOn(GradeRepository.prototype, "create")
      .mockResolvedValue({ id: "new-id" } as never);

    await service.create({ grade: "A", minimumScore: 75, maximumScore: 75 } as CreateGradeDto);
    await service.create({ grade: "B", minimumScore: 75 } as CreateGradeDto);

    expect(overlap).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("restores a soft-deleted grade instead of inserting a duplicate", async () => {
    jest
      .spyOn(GradeRepository.prototype, "findOverlapping")
      .mockResolvedValue(null);
    jest.spyOn(GradeRepository.prototype, "findByGrade").mockResolvedValue(null);
    jest
      .spyOn(GradeRepository.prototype, "findDeletedByGrade")
      .mockResolvedValue({ id: "deleted-id" } as never);
    const restore = jest
      .spyOn(GradeRepository.prototype, "restore")
      .mockResolvedValue({ id: "deleted-id" } as never);
    const create = jest.spyOn(GradeRepository.prototype, "create");

    await service.create({
      grade: "A",
      minimumScore: 85,
      maximumScore: 100,
    } as CreateGradeDto);

    expect(restore).toHaveBeenCalledWith("deleted-id", {
      grade: "A",
      minimumScore: 85,
      maximumScore: 100,
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("updates with effective scores, excludes itself, and allows name-only edits of legacy overlap", async () => {
    const current = {
      id: "grade-id",
      grade: "A",
      minimumScore: 85,
      maximumScore: 100,
    };
    jest.spyOn(GradeRepository.prototype, "findById").mockResolvedValue(current as never);
    jest.spyOn(GradeRepository.prototype, "findByGrade").mockResolvedValue(null);
    const overlap = jest
      .spyOn(GradeRepository.prototype, "findOverlapping")
      .mockResolvedValue(null);
    jest.spyOn(GradeRepository.prototype, "update").mockResolvedValue(current as never);

    await service.update("grade-id", { grade: "A+" } as UpdateGradeDto);
    expect(overlap).not.toHaveBeenCalled();

    await service.update("grade-id", { minimumScore: 90 } as UpdateGradeDto);
    expect(overlap).toHaveBeenCalledWith(90, 100, "grade-id");
  });
});
