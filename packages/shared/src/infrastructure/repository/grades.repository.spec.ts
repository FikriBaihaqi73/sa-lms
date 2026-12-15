/// <reference types="jest" />

import type { GradeEntity } from "#entities/grades.entity";
import type { PrismaClient } from "#generated/client";
import { gradeSelect } from "#selects/grades.select";
import { GradeRepository } from "./grades.repository";

describe("GradeRepository", () => {
  const create = jest.fn();
  const findFirst = jest.fn();
  const findMany = jest.fn();
  const update = jest.fn();
  const prisma = {
    grades: { create, findFirst, findMany, update },
  } as unknown as PrismaClient;
  const repository = new GradeRepository(prisma);
  const grade = { id: "grade-id" } as unknown as GradeEntity;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("creates a grade with all provided fields", async () => {
    create.mockResolvedValue(grade);

    await expect(
      repository.create({
        grade: "A",
        minimumScore: 80,
        maximumScore: 100,
        description: "Excellent",
      }),
    ).resolves.toBe(grade);

    expect(create).toHaveBeenCalledWith({
      data: {
        grade: "A",
        minimumScore: 80,
        maximumScore: 100,
        description: "Excellent",
      },
      select: gradeSelect,
    });
  });

  it("reads only non-deleted grades", async () => {
    findFirst.mockResolvedValue(grade);
    findMany.mockResolvedValue([grade]);

    await expect(repository.findById("grade-id")).resolves.toBe(grade);
    await expect(repository.findByGrade("A")).resolves.toBe(grade);
    await expect(repository.findAll()).resolves.toEqual([grade]);

    expect(findFirst).toHaveBeenNthCalledWith(1, {
      where: { id: "grade-id", deletedAt: null },
      select: gradeSelect,
    });
    expect(findFirst).toHaveBeenNthCalledWith(2, {
      where: { grade: "A", deletedAt: null },
      select: gradeSelect,
    });
    expect(findMany).toHaveBeenCalledWith({
      where: { deletedAt: null },
      select: gradeSelect,
    });
  });

  it("finds an active overlapping range and excludes the requested id", async () => {
    findFirst.mockResolvedValue(grade);

    await expect(repository.findOverlapping(85, 100, "other-id")).resolves.toBe(
      grade,
    );

    expect(findFirst).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        id: { not: "other-id" },
        minimumScore: { lte: 100 },
        maximumScore: { gte: 85 },
      },
      select: gradeSelect,
    });
  });

  it("finds a soft-deleted grade by name and restores it", async () => {
    findFirst.mockResolvedValue(grade);
    update.mockResolvedValue(grade);

    await expect(repository.findDeletedByGrade("A")).resolves.toBe(grade);
    await expect(
      repository.restore("grade-id", {
        grade: "A",
        minimumScore: 85,
        maximumScore: 100,
        description: "Excellent",
      }),
    ).resolves.toBe(grade);

    expect(findFirst).toHaveBeenCalledWith({
      where: { grade: "A", deletedAt: { not: null } },
      select: gradeSelect,
    });
    expect(update).toHaveBeenCalledWith({
      where: { id: "grade-id" },
      data: {
        grade: "A",
        minimumScore: 85,
        maximumScore: 100,
        description: "Excellent",
        deletedAt: null,
      },
      select: gradeSelect,
    });
  });

  it("updates a grade and soft-deletes it", async () => {
    update.mockResolvedValue(grade);

    await expect(
      repository.update("grade-id", {
        maximumScore: 95,
        description: "Updated",
      }),
    ).resolves.toBe(grade);
    await expect(repository.delete("grade-id")).resolves.toBe(grade);

    expect(update).toHaveBeenNthCalledWith(1, {
      where: { id: "grade-id" },
      data: { maximumScore: 95, description: "Updated" },
      select: gradeSelect,
    });
    expect(update).toHaveBeenNthCalledWith(2, {
      where: { id: "grade-id" },
      data: { deletedAt: expect.any(Date) },
      select: gradeSelect,
    });
  });
});
