import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import type { PrismaService } from "../prisma/prisma.service";
import { ExaminationTypeService } from "./examination-type.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("ExaminationTypeService", () => {
  const profile = { findFirst: jest.fn() };
  const types = {
    findFirst: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  };
  const service = new ExaminationTypeService({
    client: { profile, examinationTypes: types },
  } as unknown as PrismaService);
  const row = { id: "a", name: "Quiz" };
  beforeEach(() => {
    jest.resetAllMocks();
    profile.findFirst.mockResolvedValue({ institutionId: "i1" });
    types.findFirst.mockResolvedValue(null);
  });
  it("requires an active institution profile", async () => {
    profile.findFirst.mockResolvedValue(null);
    await expect(service.findOne("a", "user")).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(types.findFirst).not.toHaveBeenCalled();
  });
  it("scopes the list to the authenticated profile", async () => {
    types.findMany.mockResolvedValue([row]);
    types.count.mockResolvedValue(1);
    expect(await service.findAll("user", { page: 1, limit: 10 })).toEqual({
      data: [row],
      meta: { totalData: 1, totalPages: 1, currentPage: 1, perPage: 10 },
    });
    expect(profile.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user", deletedAt: null } }),
    );
    expect(types.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { institution_id: "i1", deleted_at: null },
      }),
    );
  });
  it("returns 404 for another institution on read, update and delete", async () => {
    types.updateMany.mockResolvedValue({ count: 0 });
    for (const result of [
      () => service.findOne("foreign", "user"),
      () => service.update("foreign", row, "user"),
      () => service.remove("foreign", "user"),
    ]) {
      await expect(result()).rejects.toBeInstanceOf(NotFoundException);
    }
    expect(types.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "foreign", institution_id: "i1", deleted_at: null },
      }),
    );
    expect(types.update).not.toHaveBeenCalled();
  });
  it("accepts the same name in two institutions and rejects a second active name in one", async () => {
    const names = new Set<string>();
    types.findFirst.mockImplementation(
      ({ where }: { where: { institution_id: string; name: string } }) =>
        names.has(where.institution_id + where.name) ? row : null,
    );
    types.create.mockImplementation(
      ({ data }: { data: { institution_id: string; name: string } }) => {
        names.add(data.institution_id + data.name);
        return data;
      },
    );
    await expect(service.create(row, "user")).resolves.toMatchObject({
      institution_id: "i1",
    });
    await expect(service.create(row, "user")).rejects.toBeInstanceOf(
      ConflictException,
    );
    profile.findFirst.mockResolvedValue({ institutionId: "i2" });
    await expect(service.create(row, "other")).resolves.toMatchObject({
      institution_id: "i2",
    });
    expect(types.create).toHaveBeenCalledTimes(2);
  });
  it("keeps the same name but rejects a rename to another active record", async () => {
    types.findFirst.mockResolvedValue(row);
    types.update.mockResolvedValue(row);
    await expect(service.update("a", row, "user")).resolves.toEqual(row);
    types.findFirst
      .mockResolvedValueOnce(row)
      .mockResolvedValueOnce({ id: "b" });
    await expect(
      service.update("a", { name: "Other" }, "user"),
    ).rejects.toBeInstanceOf(ConflictException);
  });
  it("maps a unique constraint race to 409 and propagates unrelated errors", async () => {
    types.create
      .mockRejectedValueOnce({ code: "P2002" })
      .mockRejectedValueOnce(new Error("offline"));
    await expect(service.create(row, "user")).rejects.toBeInstanceOf(
      ConflictException,
    );
    await expect(service.create(row, "user")).rejects.toThrow("offline");
  });
  it("blocks active usage and deletes unused records", async () => {
    types.findFirst.mockResolvedValue(row);
    types.updateMany
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 1 });
    await expect(service.remove("a", "user")).rejects.toBeInstanceOf(
      ConflictException,
    );
    await expect(service.remove("a", "user")).resolves.toEqual({
      success: true,
      id: "a",
    });
  });
});
