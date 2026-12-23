import "reflect-metadata";
import { Test, type TestingModule } from "@nestjs/testing";
import { ROLES_KEY } from "../auth/roles.decorator";
import { ExaminationTaskController } from "./examination-task.controller";
import { ExaminationTaskService } from "./examination-task.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("ExaminationTaskController", () => {
  let controller: ExaminationTaskController;
  const service = {
    findAll: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    togglePublish: jest.fn(),
    softDelete: jest.fn(),
  };
  const request = { user: { sub: "user-1" } } as unknown as Parameters<
    ExaminationTaskController["create"]
  >[0];

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExaminationTaskController],
      providers: [{ provide: ExaminationTaskService, useValue: service }],
    }).compile();
    controller = module.get(ExaminationTaskController);
  });

  it("requires admin role", () => {
    expect(Reflect.getMetadata(ROLES_KEY, ExaminationTaskController)).toEqual([
      "admin",
    ]);
  });

  it("delegates list, create, togglePublish, and delete to service", async () => {
    service.findAll.mockResolvedValue({
      data: [],
      meta: { totalData: 0, totalPages: 0, currentPage: 1, perPage: 10 },
      stats: { total: 0, published: 0, draft: 0 },
    });
    await controller.findAll(request, "exam-1", {
      page: 1,
      limit: 10,
      search: "praktik",
      isPublished: true,
      examinationTypeId: "type-1",
    });
    expect(service.findAll).toHaveBeenCalledWith(
      "exam-1",
      {
        page: 1,
        limit: 10,
        search: "praktik",
        isPublished: true,
        examinationTypeId: "type-1",
      },
      request.user,
    );

    service.create.mockResolvedValue({ id: "task-1" });
    await controller.create(request, "exam-1", {
      title: "Soal Esai",
      isPublished: false,
      questions: [
        {
          questionType: "paragraph",
          prompt: "Jelaskan jawabanmu",
          isRequired: false,
          allowOther: false,
        },
      ],
    });
    expect(service.create).toHaveBeenCalledWith(
      "exam-1",
      {
        title: "Soal Esai",
        isPublished: false,
        questions: [
          {
            questionType: "paragraph",
            prompt: "Jelaskan jawabanmu",
            isRequired: false,
            allowOther: false,
          },
        ],
      },
      request.user,
    );

    service.togglePublish.mockResolvedValue({
      id: "task-1",
      isPublished: true,
    });
    await controller.togglePublish(request, "exam-1", "task-1", {
      isPublished: true,
    });
    expect(service.togglePublish).toHaveBeenCalledWith(
      "exam-1",
      "task-1",
      true,
      request.user,
    );

    service.softDelete.mockResolvedValue({ id: "task-1" });
    await controller.delete(request, "exam-1", "task-1");
    expect(service.softDelete).toHaveBeenCalledWith(
      "exam-1",
      "task-1",
      request.user,
    );
  });
});
