import { NotFoundException } from "@nestjs/common";
import { NotificationRepository } from "@repo/shared/infrastructure/repository/notification.repository";
import type { PrismaService } from "../prisma/prisma.service";
import { NotificationService } from "./notification.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("NotificationService", () => {
  let service: NotificationService;
  let repository: jest.Mocked<NotificationRepository>;

  const mockRepository = {
    create: jest.fn(),
    findMany: jest.fn(),
    getStats: jest.fn(),
    markAllAsRead: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(() => {
    jest.restoreAllMocks();
    service = new NotificationService({
      client: {},
    } as unknown as PrismaService);
    repository = {
      create: jest
        .spyOn(NotificationRepository.prototype, "create")
        .mockImplementation(mockRepository.create),
      findMany: jest
        .spyOn(NotificationRepository.prototype, "findMany")
        .mockImplementation(mockRepository.findMany),
      getStats: jest
        .spyOn(NotificationRepository.prototype, "getStats")
        .mockImplementation(mockRepository.getStats),
      markAllAsRead: jest
        .spyOn(NotificationRepository.prototype, "markAllAsRead")
        .mockImplementation(mockRepository.markAllAsRead),
      findById: jest
        .spyOn(NotificationRepository.prototype, "findById")
        .mockImplementation(mockRepository.findById),
      update: jest
        .spyOn(NotificationRepository.prototype, "update")
        .mockImplementation(mockRepository.update),
      delete: jest
        .spyOn(NotificationRepository.prototype, "delete")
        .mockImplementation(mockRepository.delete),
    } as unknown as jest.Mocked<NotificationRepository>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("findAll", () => {
    it("should return paginated data with meta", async () => {
      const mockData = [{ id: "1", title: "Test" }];
      const mockTotal = 1;
      repository.findMany.mockResolvedValue([mockData as any, mockTotal]);

      const query = { page: 1, limit: 10 };
      const result = await service.findAll(query);

      expect(repository.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
      });
      expect(result).toEqual({
        data: mockData,
        meta: {
          total: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
      });
    });
  });

  describe("findOne", () => {
    it("should throw NotFoundException if not found", async () => {
      repository.findById.mockResolvedValue(null);
      await expect(service.findOne("invalid-id")).rejects.toThrow(
        NotFoundException,
      );
    });

    it("should return the notification", async () => {
      const mockData = { id: "1", title: "Test" };
      repository.findById.mockResolvedValue(mockData as any);

      const result = await service.findOne("1");
      expect(result).toEqual(mockData);
    });
  });

  describe("create", () => {
    it("should call repository create", async () => {
      const mockDto = { userId: "uuid", title: "Test Title" };
      const mockResult = { id: "1", ...mockDto };
      repository.create.mockResolvedValue(mockResult as any);

      const result = await service.create(mockDto as any);
      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(mockResult);
    });
  });

  describe("update", () => {
    it("should call repository update if found", async () => {
      const mockDto = { title: "Updated Title" };
      const mockData = { id: "1", title: "Test" };
      repository.findById.mockResolvedValue(mockData as any);
      repository.update.mockResolvedValue({ ...mockData, ...mockDto } as any);

      const result = await service.update("1", mockDto as any);
      expect(repository.update).toHaveBeenCalled();
      expect(result.title).toEqual("Updated Title");
    });
  });

  describe("remove", () => {
    it("should call repository delete if found", async () => {
      const mockData = { id: "1", title: "Test" };
      repository.findById.mockResolvedValue(mockData as any);
      repository.delete.mockResolvedValue(mockData as any);

      const result = await service.remove("1");
      expect(repository.delete).toHaveBeenCalledWith("1");
      expect(result).toEqual(mockData);
    });
  });

  describe("getStats", () => {
    it("should return notification stats from repository", async () => {
      repository.getStats.mockResolvedValue({
        total: 10,
        unread: 4,
        read: 6,
      });

      const result = await service.getStats();
      expect(repository.getStats).toHaveBeenCalled();
      expect(result).toEqual({ total: 10, unread: 4, read: 6 });
    });
  });

  describe("markAllAsRead", () => {
    it("should mark all unread notifications as read", async () => {
      repository.markAllAsRead.mockResolvedValue({ updatedCount: 5 });

      const result = await service.markAllAsRead("user-1");
      expect(repository.markAllAsRead).toHaveBeenCalledWith("user-1");
      expect(result).toEqual({ updatedCount: 5 });
    });
  });
});
