import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import { ProfileChangeRequestRepository } from "@repo/shared/infrastructure/repository/profile-change-request.repository";
import { RejectProfileChangeRequestSchema } from "@repo/shared/schemas/profile-change-request.schema";
import type { PrismaService } from "../prisma/prisma.service";
import { ProfileChangeRequestService } from "./profile-change-request.service";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("ProfileChangeRequestService", () => {
  const studentActor = {
    id: "prof-stu",
    userId: "user-stu",
    institutionId: "inst-1",
    fullName: "Budi Santoso",
    identityNumber: "12345678",
    gender: "Laki-laki",
    birthPlace: "Jakarta",
    birthDate: new Date("2008-01-15"),
    address: "Jl. Merdeka 1",
    phoneNumber: "08123456789",
    email: "budi@nexora.com",
    photoUrl: null,
    role: { id: "role-student", name: "student" },
    student: {
      id: "stu-1",
      studentNumber: "2026001",
      departmentId: "11111111-1111-4111-8111-111111111111",
      department: { id: "11111111-1111-4111-8111-111111111111", name: "IPA" },
      classStudents: [
        {
          classId: "22222222-2222-4222-8222-222222222222",
          classes: {
            id: "22222222-2222-4222-8222-222222222222",
            name: "X IPA 1",
          },
        },
      ],
    },
  };

  const adminActor = {
    ...studentActor,
    id: "prof-admin",
    userId: "user-admin",
    role: { id: "role-admin", name: "admin" },
    student: null,
  };

  const setup = () => {
    const prisma = {
      profile: { findFirst: jest.fn().mockResolvedValue(studentActor) },
      rolePermission: { findMany: jest.fn().mockResolvedValue([]) },
      departments: {
        findFirst: jest.fn().mockResolvedValue({ id: "dept-2" }),
      },
      classes: { findFirst: jest.fn().mockResolvedValue({ id: "cls-2" }) },
      activityLogs: { create: jest.fn().mockResolvedValue({ id: "log-1" }) },
      $transaction: jest.fn(),
    };
    return {
      prisma,
      service: new ProfileChangeRequestService({
        client: prisma,
      } as unknown as PrismaService),
    };
  };

  afterEach(() => jest.restoreAllMocks());

  it("rejects non-editable system fields like roleId", async () => {
    const { service } = setup();
    await expect(
      service.createMyRequest("user-stu", {
        fieldName: "roleId",
        newValue: "role-admin",
        reason: "Ingin jadi admin",
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("prevents duplicate Pending request on the same field", async () => {
    const { service } = setup();
    jest
      .spyOn(
        ProfileChangeRequestRepository.prototype,
        "findPendingByUserAndField",
      )
      .mockResolvedValue({ id: "req-pending", status: "pending" } as never);

    await expect(
      service.createMyRequest("user-stu", {
        fieldName: "studentNumber",
        newValue: "2026999",
        reason: "Perbaikan NIS",
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("enforces edit limit per window", async () => {
    const { service } = setup();
    jest
      .spyOn(
        ProfileChangeRequestRepository.prototype,
        "findPendingByUserAndField",
      )
      .mockResolvedValue(null);
    jest
      .spyOn(
        ProfileChangeRequestRepository.prototype,
        "countRecentEditsByUserAndField",
      )
      .mockResolvedValue(2);

    await expect(
      service.createMyRequest("user-stu", {
        fieldName: "studentNumber",
        newValue: "2026999",
        reason: "Perbaikan NIS lagi",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("creates Pending Approval request for academic fields without overwriting active data", async () => {
    const { prisma, service } = setup();
    jest
      .spyOn(
        ProfileChangeRequestRepository.prototype,
        "findPendingByUserAndField",
      )
      .mockResolvedValue(null);
    jest
      .spyOn(
        ProfileChangeRequestRepository.prototype,
        "countRecentEditsByUserAndField",
      )
      .mockResolvedValue(0);
    const createSpy = jest
      .spyOn(ProfileChangeRequestRepository.prototype, "create")
      .mockResolvedValue({
        id: "req-1",
        fieldName: "studentNumber",
        oldValue: "2026001",
        newValue: "2026999",
        status: "pending",
      } as never);

    const result = await service.createMyRequest("user-stu", {
      fieldName: "studentNumber",
      newValue: "2026999",
      reason: "Salah ketik NIS awal",
    });

    expect(result.status).toBe("pending");
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        fieldName: "studentNumber",
        oldValue: "2026001",
        newValue: "2026999",
        status: "pending",
      }),
    );
    expect(prisma.activityLogs.create).toHaveBeenCalled();
  });

  it("forbids non-admin users from approving or rejecting requests", async () => {
    const { service } = setup();
    await expect(
      service.approve("req-1", "user-stu", {}),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.reject("req-1", "user-stu", {
        rejectionReason: "Tidak valid",
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("requires rejectionReason when rejecting and delegates atomic approve/reject for institution admin", async () => {
    expect(
      RejectProfileChangeRequestSchema.safeParse({ rejectionReason: "abc" })
        .success,
    ).toBe(false);
    expect(
      RejectProfileChangeRequestSchema.safeParse({
        rejectionReason: "Dokumen pendukung tidak sesuai",
      }).success,
    ).toBe(true);

    const { prisma, service } = setup();
    prisma.profile.findFirst.mockResolvedValue(adminActor);
    const approveSpy = jest
      .spyOn(ProfileChangeRequestRepository.prototype, "approveAtomically")
      .mockResolvedValue({ id: "req-1", status: "approved" } as never);
    const rejectSpy = jest
      .spyOn(ProfileChangeRequestRepository.prototype, "rejectAtomically")
      .mockResolvedValue({ id: "req-2", status: "rejected" } as never);

    await service.approve("req-1", "user-admin", { note: "Terverifikasi" });
    expect(approveSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: "req-1",
        reviewerUserId: "user-admin",
        institutionId: "inst-1",
      }),
    );

    await service.reject("req-2", "user-admin", {
      rejectionReason: "Dokumen tidak sesuai",
    });
    expect(rejectSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: "req-2",
        reviewerUserId: "user-admin",
        institutionId: "inst-1",
        rejectionReason: "Dokumen tidak sesuai",
      }),
    );
  });
});
