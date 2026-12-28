import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { ClassAnnouncementRepository } from "@repo/shared/infrastructure/repository/class-announcement.repository";
import type { PrismaService } from "../prisma/prisma.service.js";
import { ClassAnnouncementsService } from "./class-announcements.service.js";

jest.mock("../prisma/prisma.service.js", () => ({
  PrismaService: class PrismaService {},
}));

const USER = "user-a";
const INSTITUTION = "institution-a";
const FOREIGN_CLASS = "class-b";

describe("ClassAnnouncementsService institution scope", () => {
  let service: ClassAnnouncementsService;
  let profileFindFirst: jest.Mock;
  let classFindFirst: jest.Mock;
  let announcementCount: jest.Mock;
  let classCount: jest.Mock;

  beforeEach(() => {
    profileFindFirst = jest
      .fn()
      .mockResolvedValue({ institutionId: INSTITUTION });
    classFindFirst = jest.fn().mockResolvedValue({ id: "class-a" });
    announcementCount = jest.fn().mockResolvedValue(0);
    classCount = jest.fn().mockResolvedValue(0);
    service = new ClassAnnouncementsService({
      client: {
        profile: { findFirst: profileFindFirst },
        classes: { findFirst: classFindFirst, count: classCount },
        classAnnouncement: { count: announcementCount },
      } as never,
    } as PrismaService);
  });

  afterEach(() => jest.restoreAllMocks());

  it("requires an active user profile for all operations", async () => {
    profileFindFirst.mockResolvedValue(null);
    await expect(service.findAll({}, USER)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(service.stats(USER)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(
      service.create({ classId: "class-a", title: "Title" }, USER),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.findById("item", USER)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(service.update("item", {}, USER)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(service.remove("item", USER)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("scopes the list by institution and forwards class filter and pagination", async () => {
    const findAll = jest
      .spyOn(ClassAnnouncementRepository.prototype, "findAll")
      .mockResolvedValue({ data: [], meta: { total: 0 } });
    await service.findAll(
      { search: "exam", classId: "class-a", page: 2, limit: 6 },
      USER,
    );
    expect(findAll).toHaveBeenCalledWith({
      skip: 6,
      take: 6,
      institutionId: INSTITUTION,
      search: "exam",
      classId: "class-a",
    });
  });

  it("rejects create when the class is outside the caller institution", async () => {
    classFindFirst.mockResolvedValue(null);
    const create = jest.spyOn(ClassAnnouncementRepository.prototype, "create");
    await expect(
      service.create({ classId: FOREIGN_CLASS, title: "Title" }, USER),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(classFindFirst).toHaveBeenCalledWith({
      where: {
        id: FOREIGN_CLASS,
        institution_id: INSTITUTION,
        deleted_at: null,
      },
      select: { id: true },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("returns 404 when a list filter names a class outside the institution", async () => {
    classFindFirst.mockResolvedValue(null);
    const findAll = jest.spyOn(
      ClassAnnouncementRepository.prototype,
      "findAll",
    );
    await expect(
      service.findAll({ classId: FOREIGN_CLASS }, USER),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(findAll).not.toHaveBeenCalled();
  });

  it("scopes detail, update and delete so foreign announcements are 404", async () => {
    const findById = jest
      .spyOn(ClassAnnouncementRepository.prototype, "findById")
      .mockResolvedValue(null);
    const update = jest.spyOn(ClassAnnouncementRepository.prototype, "update");
    const remove = jest
      .spyOn(ClassAnnouncementRepository.prototype, "delete")
      .mockResolvedValue(0);
    await expect(service.findById("foreign-item", USER)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.update("foreign-item", { classId: "class-a" }, USER),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove("foreign-item", USER)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(findById).toHaveBeenCalledWith("foreign-item", INSTITUTION);
    expect(update).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith("foreign-item", INSTITUTION);
  });

  it("validates and applies classId on update", async () => {
    jest
      .spyOn(ClassAnnouncementRepository.prototype, "findById")
      .mockResolvedValue({ id: "item", classId: "class-a" } as never);
    const update = jest
      .spyOn(ClassAnnouncementRepository.prototype, "update")
      .mockResolvedValue({ id: "item", classId: "class-b" } as never);
    await service.update(
      "item",
      { classId: "class-b", title: "Updated" },
      USER,
    );
    expect(classFindFirst).toHaveBeenCalledWith({
      where: { id: "class-b", institution_id: INSTITUTION, deleted_at: null },
      select: { id: true },
    });
    expect(update).toHaveBeenCalledWith("item", INSTITUTION, {
      classId: "class-b",
      title: "Updated",
    });
  });

  it("scopes statistics to the resolved institution", async () => {
    announcementCount.mockResolvedValueOnce(12).mockResolvedValueOnce(3);
    classCount.mockResolvedValueOnce(5).mockResolvedValueOnce(7);
    await expect(service.stats(USER)).resolves.toEqual({
      total: 12,
      classesReached: 5,
      thisWeek: 3,
      classesWithoutAnnouncements: 2,
    });
    expect(announcementCount).toHaveBeenNthCalledWith(1, {
      where: {
        deletedAt: null,
        class: { institution_id: INSTITUTION, deleted_at: null },
      },
    });
    expect(announcementCount).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: expect.objectContaining({
          deletedAt: null,
          class: { institution_id: INSTITUTION, deleted_at: null },
          createdAt: { gte: expect.any(Date) },
        }),
      }),
    );
    expect(classCount).toHaveBeenNthCalledWith(1, {
      where: {
        institution_id: INSTITUTION,
        deleted_at: null,
        classAnnouncements: { some: { deletedAt: null } },
      },
    });
  });

  it("uses a different admin profile institution for statistics", async () => {
    profileFindFirst.mockResolvedValue({ institutionId: "institution-b" });
    announcementCount.mockResolvedValue(0);
    classCount.mockResolvedValue(0);
    await expect(service.stats("user-b")).resolves.toEqual({
      total: 0,
      classesReached: 0,
      thisWeek: 0,
      classesWithoutAnnouncements: 0,
    });
    expect(profileFindFirst).toHaveBeenCalledWith({
      where: { userId: "user-b", deletedAt: null },
      select: { institutionId: true },
    });
    expect(announcementCount).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        class: { institution_id: "institution-b", deleted_at: null },
      },
    });
    expect(classCount).toHaveBeenNthCalledWith(1, {
      where: {
        institution_id: "institution-b",
        deleted_at: null,
        classAnnouncements: { some: { deletedAt: null } },
      },
    });
  });
});
