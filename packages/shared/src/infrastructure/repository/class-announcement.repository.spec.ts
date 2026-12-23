import type { PrismaClient } from "#generated/client";
import { ClassAnnouncementRepository } from "./class-announcement.repository";

describe("ClassAnnouncementRepository", () => {
  const prisma = {
    classAnnouncement: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      updateMany: jest.fn(),
    },
    classes: { count: jest.fn() },
  } as unknown as PrismaClient;
  const repository = new ClassAnnouncementRepository(prisma);
  const client = prisma as unknown as {
    classAnnouncement: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      count: jest.Mock;
      updateMany: jest.Mock;
    };
    classes: { count: jest.Mock };
  };

  beforeEach(() => jest.clearAllMocks());

  it("filters list and total by active classes in the institution and soft-delete", async () => {
    client.classAnnouncement.findMany.mockResolvedValue([]);
    client.classAnnouncement.count.mockResolvedValue(0);
    await repository.findAll({
      institutionId: "inst-a",
      classId: "class-a",
      search: "word",
      skip: 0,
      take: 6,
    });
    expect(client.classAnnouncement.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deletedAt: null,
          class: { institution_id: "inst-a", deleted_at: null },
          classId: "class-a",
        }),
      }),
    );
    expect(client.classAnnouncement.count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          class: { institution_id: "inst-a", deleted_at: null },
        }),
      }),
    );
  });

  it("counts only active, non-deleted announcements and active institution classes", async () => {
    client.classAnnouncement.count
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(2);
    client.classes.count.mockResolvedValueOnce(2).mockResolvedValueOnce(5);
    await expect(
      repository.stats("inst-a", new Date("2026-12-16T00:00:00Z")),
    ).resolves.toEqual({
      total: 4,
      classesReached: 2,
      thisWeek: 2,
      classesWithoutAnnouncements: 3,
    });
    expect(client.classes.count).toHaveBeenNthCalledWith(1, {
      where: {
        institution_id: "inst-a",
        deleted_at: null,
        classAnnouncements: { some: { deletedAt: null } },
      },
    });
    expect(client.classes.count).toHaveBeenNthCalledWith(2, {
      where: { institution_id: "inst-a", deleted_at: null },
    });
  });

  it("returns zero statistics for an institution with no active classes or announcements", async () => {
    client.classAnnouncement.count.mockResolvedValue(0);
    client.classes.count.mockResolvedValue(0);
    await expect(repository.stats("inst-empty", new Date())).resolves.toEqual({
      total: 0,
      classesReached: 0,
      thisWeek: 0,
      classesWithoutAnnouncements: 0,
    });
    expect(client.classes.count).toHaveBeenCalledWith({
      where: {
        institution_id: "inst-empty",
        deleted_at: null,
        classAnnouncements: { some: { deletedAt: null } },
      },
    });
  });

  it("makes update and soft delete atomic within the institution relation", async () => {
    client.classAnnouncement.updateMany.mockResolvedValue({ count: 1 });
    client.classAnnouncement.findFirst.mockResolvedValue({ id: "item" });
    await repository.update("item", "inst-a", { title: "Updated" });
    expect(client.classAnnouncement.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "item",
          deletedAt: null,
          class: { institution_id: "inst-a", deleted_at: null },
        },
      }),
    );

    await repository.delete("item", "inst-a");
    expect(client.classAnnouncement.updateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          id: "item",
          deletedAt: null,
          class: { institution_id: "inst-a", deleted_at: null },
        },
      }),
    );
  });
});
