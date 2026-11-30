import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { ClassSubjectsRepository } from "@repo/shared/infrastructure/repository/class-subjects.repository";
import { ModuleRepository } from "@repo/shared/infrastructure/repository/module.repository";
import type { CreateModuleDto } from "@repo/shared/schemas/module.schema";
import type { PrismaService } from "../prisma/prisma.service";
import { LearningModuleService } from "./module.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("LearningModuleService", () => {
  const user = { sub: "user-1" };
  let service: LearningModuleService;
  let profileFindFirst: jest.Mock;

  beforeEach(() => {
    profileFindFirst = jest.fn().mockResolvedValue({
      institutionId: "institution-a",
    });
    service = new LearningModuleService({
      client: { profile: { findFirst: profileFindFirst } },
    } as unknown as PrismaService);
    jest
      .spyOn(ClassSubjectsRepository.prototype, "findById")
      .mockResolvedValue({ id: "class-subject-id" } as never);
  });

  afterEach(() => jest.restoreAllMocks());

  it("forwards the search filter and institution when retrieving modules", async () => {
    const findAll = jest
      .spyOn(ModuleRepository.prototype, "findAll")
      .mockResolvedValue({
        data: [],
        meta: { totalData: 0, totalPages: 0, currentPage: 1, perPage: 10 },
      });

    await service.findAll(1, 10, { search: "mathematics" }, user);

    expect(findAll).toHaveBeenCalledWith(
      1,
      10,
      { search: "mathematics" },
      "institution-a",
    );
  });

  it("rejects a class subject from another institution", async () => {
    jest
      .spyOn(ClassSubjectsRepository.prototype, "findById")
      .mockResolvedValue(null);

    await expect(
      service.create(
        { class_subject_id: "class-subject-id", title: "Mathematics" } as CreateModuleDto,
        user,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(ClassSubjectsRepository.prototype.findById).toHaveBeenCalledWith(
      "class-subject-id",
      "institution-a",
    );
  });

  it("rejects a user without an institution", async () => {
    profileFindFirst.mockResolvedValue(null);

    await expect(service.findAll(1, 10, {}, user)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("rejects a module from another institution for detail, update, and delete", async () => {
    jest.spyOn(ModuleRepository.prototype, "findById").mockResolvedValue(null);

    await expect(service.findOne("module-b", user)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.update("module-b", { title: "Updated" }, user),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove("module-b", user)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("maps Prisma duplicate and relation errors", async () => {
    jest
      .spyOn(ModuleRepository.prototype, "create")
      .mockRejectedValue({ code: "P2002" });
    await expect(
      service.create(
        { class_subject_id: "class-subject-id", title: "Mathematics" } as CreateModuleDto,
        user,
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    jest
      .spyOn(ModuleRepository.prototype, "create")
      .mockRejectedValue({ code: "P2003" });
    await expect(
      service.create(
        { class_subject_id: "class-subject-id", title: "Mathematics" } as CreateModuleDto,
        user,
      ),
    ).rejects.toThrow("Relasi data modul tidak valid.");
  });
});
