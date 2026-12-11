import { NotFoundException } from "@nestjs/common";
import { ModuleRepository } from "@repo/shared/infrastructure/repository/module.repository";
import { ModuleContentRepository } from "@repo/shared/infrastructure/repository/module-content.repository";
import type { CreateModuleContentDto } from "@repo/shared/schemas/module-content.schema";
import type { PrismaService } from "../prisma/prisma.service";
import { ModuleContentService } from "./module-content.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("ModuleContentService", () => {
  let service: ModuleContentService;
  const profileFindFirst = jest.fn();

  beforeEach(() => {
    profileFindFirst.mockResolvedValue({ institutionId: "inst-1" });
    service = new ModuleContentService({
      client: { profile: { findFirst: profileFindFirst } },
    } as unknown as PrismaService);
    jest
      .spyOn(ModuleRepository.prototype, "findById")
      .mockResolvedValue({ id: "module-id" } as never);
    jest
      .spyOn(ModuleContentRepository.prototype, "findByModuleId")
      .mockResolvedValue([]);
  });

  afterEach(() => jest.restoreAllMocks());

  it("forwards the search filter when retrieving module contents", async () => {
    const findAll = jest
      .spyOn(ModuleContentRepository.prototype, "findAll")
      .mockResolvedValue({
        data: [],
        meta: { totalData: 0, totalPages: 0, currentPage: 1, perPage: 10 },
      });

    await service.findAll(1, 10, { search: "lesson" }, "user-1");

    expect(findAll).toHaveBeenCalledWith(1, 10, {
      search: "lesson",
      institution_id: "inst-1",
    });
  });

  it("rejects module content for a missing module", async () => {
    jest.spyOn(ModuleRepository.prototype, "findById").mockResolvedValue(null);
    await expect(
      service.create(
        { moduleId: "missing" } as CreateModuleContentDto,
        "user-1",
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("creates and soft-deletes module content", async () => {
    const create = jest
      .spyOn(ModuleContentRepository.prototype, "create")
      .mockResolvedValue({ id: "content-id" } as never);
    jest
      .spyOn(ModuleContentRepository.prototype, "findById")
      .mockResolvedValue({ id: "content-id" } as never);
    const remove = jest
      .spyOn(ModuleContentRepository.prototype, "delete")
      .mockResolvedValue({ id: "content-id" } as never);

    await service.create(
      {
        moduleId: "module-id",
        title: "Lesson 1",
        contentType: "text",
      } as CreateModuleContentDto,
      "user-1",
    );
    await expect(service.remove("content-id", "user-1")).resolves.toEqual({
      success: true,
      id: "content-id",
    });
    expect(create).toHaveBeenCalledWith({
      moduleId: "module-id",
      title: "Lesson 1",
      contentType: "text",
      sortOrder: 1,
    });
    expect(remove).toHaveBeenCalledWith("content-id");
  });

  it("assigns the next chapter number when sortOrder is omitted", async () => {
    jest
      .spyOn(ModuleContentRepository.prototype, "findByModuleId")
      .mockResolvedValue([{ sortOrder: 2 }, { sortOrder: 5 }] as never);
    const create = jest
      .spyOn(ModuleContentRepository.prototype, "create")
      .mockResolvedValue({ id: "chapter-6" } as never);
    await service.create(
      {
        moduleId: "module-id",
        title: "Lesson 6",
        contentType: "text",
      } as CreateModuleContentDto,
      "user-1",
    );
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ sortOrder: 6 }),
    );
  });

  it("returns 404 when a chapter belongs to another institution", async () => {
    jest
      .spyOn(ModuleContentRepository.prototype, "findById")
      .mockResolvedValue(null);
    await expect(
      service.findOne("foreign-content", "user-1"),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.update("foreign-content", { title: "Changed" }, "user-1"),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.remove("foreign-content", "user-1"),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(ModuleContentRepository.prototype.findById).toHaveBeenCalledWith(
      "foreign-content",
      "inst-1",
    );
  });

  it("returns 404 when a chapter targets a module from another institution", async () => {
    jest.spyOn(ModuleRepository.prototype, "findById").mockResolvedValue(null);
    jest
      .spyOn(ModuleContentRepository.prototype, "findById")
      .mockResolvedValue({ id: "content-id" } as never);
    await expect(
      service.create(
        { moduleId: "foreign-module" } as CreateModuleContentDto,
        "user-1",
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.update("content-id", { moduleId: "foreign-module" }, "user-1"),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(ModuleRepository.prototype.findById).toHaveBeenCalledWith(
      "foreign-module",
      "inst-1",
    );
  });
});
