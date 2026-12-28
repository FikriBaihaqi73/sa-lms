import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { ExaminationScoreRepository } from "@repo/shared/infrastructure/repository/examination-score.repository";
import type { PrismaService } from "../prisma/prisma.service";
import { ExaminationScoreService } from "./examination-score.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

const user = { sub: "grader-id" };
function prisma() {
  return {
    client: {
      profile: {
        findFirst: jest
          .fn()
          .mockResolvedValue({ institutionId: "institution-id" }),
      },
      examinations: {
        findFirst: jest.fn().mockResolvedValue({
          id: "exam-id",
          classSubject: { class: { id: "class-id" } },
        }),
      },
      student: { findFirst: jest.fn().mockResolvedValue({ id: "student-id" }) },
      classStudent: {
        findFirst: jest.fn().mockResolvedValue({ id: "membership-id" }),
      },
    },
  } as unknown as PrismaService;
}

describe("ExaminationScoreService", () => {
  afterEach(() => jest.restoreAllMocks());
  it("scopes legacy list by authenticated institution", async () => {
    const service = new ExaminationScoreService(prisma());
    const spy = jest
      .spyOn(ExaminationScoreRepository.prototype, "findAll")
      .mockResolvedValue([] as never);
    await service.findAll(1, 10, undefined, user);
    expect(spy).toHaveBeenCalledWith("institution-id");
  });
  it("rejects accounts without an institution", async () => {
    const db = prisma();
    (db.client.profile.findFirst as jest.Mock).mockResolvedValue(null);
    await expect(
      new ExaminationScoreService(db).findAll(1, 10, undefined, user),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
  it("rejects an examination outside the institution", async () => {
    const db = prisma();
    (db.client.examinations.findFirst as jest.Mock).mockResolvedValue(null);
    await expect(
      new ExaminationScoreService(db).create(
        { examinationId: "exam-id", studentId: "student-id", score: 80 },
        user,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
  it("rejects students outside the examination roster", async () => {
    const db = prisma();
    (db.client.classStudent.findFirst as jest.Mock).mockResolvedValue(null);
    await expect(
      new ExaminationScoreService(db).create(
        { examinationId: "exam-id", studentId: "student-id", score: 80 },
        user,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it("sets grader metadata from the authenticated user", async () => {
    const service = new ExaminationScoreService(prisma());
    jest
      .spyOn(
        ExaminationScoreRepository.prototype,
        "findByExaminationAndStudent",
      )
      .mockResolvedValue(null);
    const spy = jest
      .spyOn(ExaminationScoreRepository.prototype, "create")
      .mockResolvedValue({ id: "score-id" } as never);
    await service.create(
      { examinationId: "exam-id", studentId: "student-id", score: 80 },
      user,
    );
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        gradedBy: "grader-id",
        gradedAt: expect.any(Date),
      }),
    );
  });
  it("maps duplicate database errors to conflict", async () => {
    const service = new ExaminationScoreService(prisma());
    jest
      .spyOn(
        ExaminationScoreRepository.prototype,
        "findByExaminationAndStudent",
      )
      .mockResolvedValue(null);
    jest
      .spyOn(ExaminationScoreRepository.prototype, "create")
      .mockRejectedValue({ code: "P2002" });
    await expect(
      service.create(
        { examinationId: "exam-id", studentId: "student-id", score: 80 },
        user,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
  it("updates only score fields and keeps record scope immutable", async () => {
    const service = new ExaminationScoreService(prisma());
    jest
      .spyOn(ExaminationScoreRepository.prototype, "findByIdScoped")
      .mockResolvedValue({ id: "score-id" } as never);
    const spy = jest
      .spyOn(ExaminationScoreRepository.prototype, "update")
      .mockResolvedValue({ id: "score-id", score: 95 } as never);
    await service.update("score-id", { score: 95 }, user);
    expect(spy).toHaveBeenCalledWith(
      "score-id",
      expect.objectContaining({
        score: 95,
        gradedBy: "grader-id",
        gradedAt: expect.any(Date),
      }),
    );
  });
});
