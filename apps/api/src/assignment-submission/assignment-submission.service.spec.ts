import { NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { AssignmentSubmissionRepository } from "@repo/shared/infrastructure/repository/assignment-submission.repository";
import { StudentGradeRepository } from "@repo/shared/infrastructure/repository/student-grade.repository";
import { PrismaService } from "../prisma/prisma.service";
import { AssignmentSubmissionService } from "./assignment-submission.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("AssignmentSubmissionService", () => {
  let service: AssignmentSubmissionService;

  const mockPrismaService = {
    client: {
      assignmentSubmission: {
        findMany: jest.fn(),
        count: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssignmentSubmissionService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<AssignmentSubmissionService>(
      AssignmentSubmissionService,
    );
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("findById", () => {
    it("should throw NotFoundException if not found", async () => {
      mockPrismaService.client.assignmentSubmission.findFirst.mockResolvedValue(
        null,
      );
      await expect(service.findById("123")).rejects.toThrow(NotFoundException);
    });
  });

  describe("student grade synchronization", () => {
    it("syncs student grade on create, update, and delete", async () => {
      const syncSpy = jest
        .spyOn(StudentGradeRepository.prototype, "syncByAssignmentId")
        .mockResolvedValue(undefined);
      jest
        .spyOn(AssignmentSubmissionRepository.prototype, "create")
        .mockResolvedValue({
          id: "sub-1",
          assignmentId: "ass-1",
          studentId: "stu-1",
        } as never);
      jest
        .spyOn(AssignmentSubmissionRepository.prototype, "findById")
        .mockResolvedValue({
          id: "sub-1",
          assignmentId: "ass-1",
          studentId: "stu-1",
        } as never);
      jest
        .spyOn(AssignmentSubmissionRepository.prototype, "update")
        .mockResolvedValue({
          id: "sub-1",
          assignmentId: "ass-1",
          studentId: "stu-1",
        } as never);
      jest
        .spyOn(AssignmentSubmissionRepository.prototype, "delete")
        .mockResolvedValue({ id: "sub-1" } as never);

      await service.create({
        assignmentId: "ass-1",
        studentId: "stu-1",
        score: 85,
      } as never);
      await service.update("sub-1", { score: 90 } as never);
      await service.delete("sub-1");

      expect(syncSpy).toHaveBeenCalledTimes(3);
      expect(syncSpy).toHaveBeenCalledWith("ass-1", "stu-1");
    });
  });
});
