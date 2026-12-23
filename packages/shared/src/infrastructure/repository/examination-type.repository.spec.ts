import type { PrismaClient } from "#generated/client";
import { ExaminationTypeRepository } from "./examination-type.repository";

describe("ExaminationTypeRepository", () => {
  const types = {
    create: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  };
  const repository = new ExaminationTypeRepository({
    examinationTypes: types,
  } as unknown as PrismaClient);
  const active = { institution_id: "inst", deleted_at: null };
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("restricts id and name lookups to active records within the institution", async () => {
    types.findFirst.mockResolvedValue(null);
    expect(await repository.findById("inst", "id")).toBeNull();
    expect(await repository.findByName("inst", "Quiz")).toBeNull();
    expect(types.findFirst).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ where: { ...active, id: "id" } }),
    );
    expect(types.findFirst).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ where: { ...active, name: "Quiz" } }),
    );
  });
  it("writes only the allowed fields with a null default description", async () => {
    types.findFirst.mockResolvedValue(null);
    const input = { name: "Quiz", institution_id: "foreign" };
    await repository.create("inst", input);
    expect(types.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { institution_id: "inst", name: "Quiz", description: null },
      }),
    );
  });
  it("restores the archived id with a new description", async () => {
    types.findFirst.mockResolvedValue({ id: "old" });
    await repository.create("inst", { name: "Quiz", description: "Updated" });
    const key = {
      institution_id: "inst",
      name: "Quiz",
      deleted_at: { not: null },
    };
    expect(types.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: key }),
    );
    expect(types.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "old", ...key },
        data: { description: "Updated", deleted_at: null },
      }),
    );
    expect(types.create).not.toHaveBeenCalled();
  });
  it("limits updates to supplied fields of active scoped records", async () => {
    await repository.update("inst", "id", { description: "New" });
    expect(types.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "id", ...active },
        data: { description: "New" },
      }),
    );
  });
  it("soft deletes only when no active records reference the type", async () => {
    await repository.delete("inst", "id");
    expect(types.updateMany).toHaveBeenCalledWith({
      where: {
        id: "id",
        ...active,
        examinations: { none: { deletedAt: null } },
        examinationTasks: { none: { deletedAt: null } },
      },
      data: { deleted_at: expect.any(Date) },
    });
  });
  it("uses identical search and institution scope for data and totals", async () => {
    types.count.mockResolvedValue(6);
    types.findMany.mockResolvedValue([]);
    const result = await repository.findAll("inst", 2, 5, "quiz");
    const where = {
      ...active,
      OR: [
        { name: { contains: "quiz", mode: "insensitive" } },
        { description: { contains: "quiz", mode: "insensitive" } },
      ],
    };
    expect(types.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 5, take: 5, where }),
    );
    expect(types.count).toHaveBeenCalledWith({ where });
    expect(result.meta).toEqual({
      totalData: 6,
      totalPages: 2,
      currentPage: 2,
      perPage: 5,
    });
  });
});
