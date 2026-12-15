import { Reflector } from "@nestjs/core";
import { Test, type TestingModule } from "@nestjs/testing";
import { ResponseHelper } from "@repo/shared/http/response";
import { ROLES_KEY } from "../auth/roles.decorator";
import { ExaminationTypeController } from "./examination-type.controller";
import { ExaminationTypeService } from "./examination-type.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("ExaminationTypeController", () => {
  const req = { user: { sub: "admin-1" } } as never;
  let controller: ExaminationTypeController;
  let service: ExaminationTypeService;

  const mockService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExaminationTypeController],
      providers: [
        {
          provide: ExaminationTypeService,
          useValue: mockService,
        },
      ],
    }).compile();

    controller = module.get<ExaminationTypeController>(
      ExaminationTypeController,
    );
    service = module.get<ExaminationTypeService>(ExaminationTypeService);
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("role authorization", () => {
    const reflector = new Reflector();

    it("restricts the controller to the admin role only", () => {
      const requiredRoles = reflector.get<string[]>(
        ROLES_KEY,
        ExaminationTypeController,
      );

      expect(requiredRoles).toEqual(["admin"]);
      expect(requiredRoles).not.toContain("superadmin");
    });

    it("declares the same required roles on every handler", () => {
      const handlers = [
        ExaminationTypeController.prototype.findAll,
        ExaminationTypeController.prototype.findOne,
        ExaminationTypeController.prototype.create,
        ExaminationTypeController.prototype.update,
        ExaminationTypeController.prototype.remove,
      ];

      for (const handler of handlers) {
        const perHandler = reflector.get<string[]>(ROLES_KEY, handler);
        expect(perHandler).toBeUndefined();
      }
      expect(
        reflector.get<string[]>(ROLES_KEY, ExaminationTypeController),
      ).toEqual(["admin"]);
    });
  });

  describe("endpoints", () => {
    const mockRecord = {
      id: "at-1",
      name: "Tugas Mandiri",
      description: "Tugas individu di rumah",
    };

    it("findAll wraps the list", async () => {
      const meta = { totalData: 1, totalPages: 1, currentPage: 1, perPage: 10 };
      mockService.findAll.mockResolvedValue({ data: [mockRecord], meta });

      const result = await controller.findAll(req, { page: 1, limit: 10 });

      expect(result).toEqual(
        ResponseHelper.success(
          [mockRecord],
          "Examination types retrieved successfully",
          200,
          meta,
        ),
      );
      expect(service.findAll).toHaveBeenCalledWith("admin-1", {
        page: 1,
        limit: 10,
      });
    });

    it("findOne wraps the detail", async () => {
      mockService.findOne.mockResolvedValue(mockRecord);

      const result = await controller.findOne(req, "at-1");

      expect(result).toEqual(
        ResponseHelper.success(
          mockRecord,
          "Examination type detail retrieved successfully",
        ),
      );
      expect(service.findOne).toHaveBeenCalledWith("at-1", "admin-1");
    });

    it("create returns 201", async () => {
      mockService.create.mockResolvedValue(mockRecord);
      const dto = { name: "Tugas Kelompok" };

      const result = await controller.create(req, dto as never);

      expect(result).toEqual(
        ResponseHelper.success(
          mockRecord,
          "Examination type created successfully",
          201,
        ),
      );
      expect(service.create).toHaveBeenCalledWith(dto, "admin-1");
    });

    it("update forwards id and dto", async () => {
      mockService.update.mockResolvedValue(mockRecord);
      const dto = { name: "Tugas Praktikum" };

      const result = await controller.update(req, "at-1", dto as never);

      expect(result).toEqual(
        ResponseHelper.success(
          mockRecord,
          "Examination type updated successfully",
        ),
      );
      expect(service.update).toHaveBeenCalledWith("at-1", dto, "admin-1");
    });

    it("remove forwards id", async () => {
      mockService.remove.mockResolvedValue({ success: true, id: "at-1" });

      const result = await controller.remove(req, "at-1");

      expect(result).toEqual(
        ResponseHelper.success(
          { success: true, id: "at-1" },
          "Examination type deleted successfully",
        ),
      );
      expect(service.remove).toHaveBeenCalledWith("at-1", "admin-1");
    });
  });
});
