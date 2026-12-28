import type { ProfileChangeRequestEntity } from "#entities/profile-change-request.entity";
import type { Prisma, PrismaClient } from "#generated/client";
import type { StudentProfileFieldName } from "#schemas/profile-change-request.schema";
import { profileChangeRequestSelect } from "#selects/profile-change-request.select";

export interface ProfileChangeRequestSearchInput {
  institutionId: string;
  userId?: string;
  status?: "pending" | "approved" | "rejected";
  fieldName?: StudentProfileFieldName;
  search?: string;
}

export interface ProfileChangeRequestPaginationResult {
  data: ProfileChangeRequestEntity[];
  meta: {
    totalData: number;
    totalPages: number;
    currentPage: number;
    perPage: number;
  };
}

export class ProfileChangeRequestError extends Error {
  constructor(
    public readonly code:
      | "NOT_FOUND"
      | "NOT_PENDING"
      | "CONFLICT"
      | "INVALID_RELATION",
    message: string,
  ) {
    super(message);
  }
}

export class ProfileChangeRequestRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: {
    institutionId: string;
    userId: string;
    profileId: string;
    studentId?: string | null;
    fieldName: string;
    oldValue?: string | null;
    newValue: string;
    reason?: string | null;
    status?: string;
    reviewedBy?: string | null;
    reviewedAt?: Date | null;
  }): Promise<ProfileChangeRequestEntity> {
    return this.prisma.profileChangeRequests.create({
      data: {
        institutionId: data.institutionId,
        userId: data.userId,
        profileId: data.profileId,
        ...(data.studentId ? { studentId: data.studentId } : {}),
        fieldName: data.fieldName,
        ...(data.oldValue !== undefined ? { oldValue: data.oldValue } : {}),
        newValue: data.newValue,
        ...(data.reason !== undefined ? { reason: data.reason } : {}),
        status: data.status ?? "pending",
        ...(data.reviewedBy ? { reviewedBy: data.reviewedBy } : {}),
        ...(data.reviewedAt ? { reviewedAt: data.reviewedAt } : {}),
      },
      select: profileChangeRequestSelect,
    });
  }

  async findByIdScoped(
    id: string,
    institutionId: string,
  ): Promise<ProfileChangeRequestEntity | null> {
    return this.prisma.profileChangeRequests.findFirst({
      where: { id, institutionId, deletedAt: null },
      select: profileChangeRequestSelect,
    });
  }

  async findPendingByUserAndField(
    userId: string,
    fieldName: string,
  ): Promise<ProfileChangeRequestEntity | null> {
    return this.prisma.profileChangeRequests.findFirst({
      where: {
        userId,
        fieldName,
        status: "pending",
        deletedAt: null,
      },
      select: profileChangeRequestSelect,
    });
  }

  async countRecentEditsByUserAndField(
    userId: string,
    fieldName: string,
    windowDays: number,
  ): Promise<number> {
    const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
    return this.prisma.profileChangeRequests.count({
      where: {
        userId,
        fieldName,
        status: "approved",
        deletedAt: null,
        createdAt: { gte: since },
      },
    });
  }

  async findAll(
    page = 1,
    limit = 10,
    filters: ProfileChangeRequestSearchInput,
  ): Promise<ProfileChangeRequestPaginationResult> {
    const currentPage = Math.max(Math.floor(page || 1), 1);
    const perPage = Math.min(Math.max(Math.floor(limit || 10), 1), 100);
    const term = filters.search?.trim();

    const where: Prisma.ProfileChangeRequestsWhereInput = {
      institutionId: filters.institutionId,
      deletedAt: null,
      ...(filters.userId ? { userId: filters.userId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.fieldName ? { fieldName: filters.fieldName } : {}),
      ...(term
        ? {
            OR: [
              { fieldName: { contains: term, mode: "insensitive" } },
              { oldValue: { contains: term, mode: "insensitive" } },
              { newValue: { contains: term, mode: "insensitive" } },
              {
                profile: {
                  fullName: { contains: term, mode: "insensitive" },
                },
              },
              {
                student: {
                  studentNumber: { contains: term, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };

    const [data, totalData] = await Promise.all([
      this.prisma.profileChangeRequests.findMany({
        where,
        select: profileChangeRequestSelect,
        orderBy: { createdAt: "desc" },
        skip: (currentPage - 1) * perPage,
        take: perPage,
      }),
      this.prisma.profileChangeRequests.count({ where }),
    ]);

    return {
      data,
      meta: {
        totalData,
        totalPages: Math.ceil(totalData / perPage),
        currentPage,
        perPage,
      },
    };
  }

  async approveAtomically(params: {
    requestId: string;
    reviewerUserId: string;
    institutionId: string;
    note?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<ProfileChangeRequestEntity> {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.profileChangeRequests.findFirst({
        where: {
          id: params.requestId,
          institutionId: params.institutionId,
          deletedAt: null,
        },
        select: profileChangeRequestSelect,
      });

      if (!request) {
        throw new ProfileChangeRequestError(
          "NOT_FOUND",
          "Pengajuan perubahan profil tidak ditemukan.",
        );
      }

      if (request.status !== "pending") {
        throw new ProfileChangeRequestError(
          "NOT_PENDING",
          "Pengajuan perubahan ini sudah diproses sebelumnya.",
        );
      }

      const newValue = request.newValue ?? "";
      const fieldName = request.fieldName as StudentProfileFieldName;

      // Terapkan pembaruan data ke tabel target secara atomic
      if (
        fieldName === "fullName" ||
        fieldName === "identityNumber" ||
        fieldName === "gender" ||
        fieldName === "birthPlace" ||
        fieldName === "address" ||
        fieldName === "phoneNumber" ||
        fieldName === "email" ||
        fieldName === "photoUrl"
      ) {
        await tx.profile.update({
          where: { id: request.profileId },
          data: { [fieldName]: newValue },
        });
      } else if (fieldName === "birthDate") {
        await tx.profile.update({
          where: { id: request.profileId },
          data: { birthDate: new Date(newValue) },
        });
      } else if (fieldName === "studentNumber") {
        if (!request.studentId) {
          throw new ProfileChangeRequestError(
            "INVALID_RELATION",
            "Data siswa tidak ditemukan pada pengajuan ini.",
          );
        }
        const duplicate = await tx.student.findFirst({
          where: {
            studentNumber: newValue,
            id: { not: request.studentId },
            deletedAt: null,
          },
          select: { id: true },
        });
        if (duplicate) {
          throw new ProfileChangeRequestError(
            "CONFLICT",
            "NIS / NISN baru sudah digunakan oleh siswa lain.",
          );
        }
        await tx.student.update({
          where: { id: request.studentId },
          data: { studentNumber: newValue },
        });
      } else if (fieldName === "departmentId") {
        if (!request.studentId) {
          throw new ProfileChangeRequestError(
            "INVALID_RELATION",
            "Data siswa tidak ditemukan pada pengajuan ini.",
          );
        }
        const department = await tx.departments.findFirst({
          where: {
            id: newValue,
            institution_id: params.institutionId,
            deleted_at: null,
          },
          select: { id: true },
        });
        if (!department) {
          throw new ProfileChangeRequestError(
            "INVALID_RELATION",
            "Jurusan tidak ditemukan di institusi ini.",
          );
        }
        await tx.student.update({
          where: { id: request.studentId },
          data: { departmentId: newValue },
        });
      } else if (fieldName === "classId") {
        if (!request.studentId) {
          throw new ProfileChangeRequestError(
            "INVALID_RELATION",
            "Data siswa tidak ditemukan pada pengajuan ini.",
          );
        }
        const targetClass = await tx.classes.findFirst({
          where: {
            id: newValue,
            institution_id: params.institutionId,
            deleted_at: null,
          },
          select: { id: true },
        });
        if (!targetClass) {
          throw new ProfileChangeRequestError(
            "INVALID_RELATION",
            "Kelas tidak ditemukan di institusi ini.",
          );
        }
        const existingEnrollment = await tx.classStudent.findFirst({
          where: { studentId: request.studentId, deletedAt: null },
          orderBy: { createdAt: "desc" },
          select: { id: true },
        });
        if (existingEnrollment) {
          await tx.classStudent.update({
            where: { id: existingEnrollment.id },
            data: { classId: newValue },
          });
        } else {
          await tx.classStudent.create({
            data: { studentId: request.studentId, classId: newValue },
          });
        }
      } else {
        throw new ProfileChangeRequestError(
          "INVALID_RELATION",
          `Field ${fieldName} tidak didukung untuk approval.`,
        );
      }

      const updatedRequest = await tx.profileChangeRequests.update({
        where: { id: request.id },
        data: {
          status: "approved",
          reviewedBy: params.reviewerUserId,
          reviewedAt: new Date(),
        },
        select: profileChangeRequestSelect,
      });

      await tx.activityLogs.create({
        data: {
          user_id: params.reviewerUserId,
          module: "profile_change_requests",
          action: "APPROVE",
          table_name: "profile_change_requests",
          record_id: request.id,
          old_data: {
            fieldName: request.fieldName,
            value: request.oldValue,
            targetUserId: request.userId,
          },
          new_data: {
            fieldName: request.fieldName,
            value: request.newValue,
            targetUserId: request.userId,
            status: "approved",
          },
          details: params.note
            ? `Admin menyetujui perubahan ${request.fieldName}: ${params.note}`
            : `Admin menyetujui perubahan ${request.fieldName}`,
          ...(params.ipAddress ? { ip_address: params.ipAddress } : {}),
          ...(params.userAgent ? { user_agent: params.userAgent } : {}),
        },
      });

      await tx.notifications.create({
        data: {
          user_id: request.userId,
          title: "Pengajuan Perubahan Profil Disetujui",
          message: `Perubahan pada ${request.fieldName} telah disetujui oleh admin.`,
          is_read: false,
        },
      });

      return updatedRequest;
    });
  }

  async rejectAtomically(params: {
    requestId: string;
    reviewerUserId: string;
    institutionId: string;
    rejectionReason: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<ProfileChangeRequestEntity> {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.profileChangeRequests.findFirst({
        where: {
          id: params.requestId,
          institutionId: params.institutionId,
          deletedAt: null,
        },
        select: profileChangeRequestSelect,
      });

      if (!request) {
        throw new ProfileChangeRequestError(
          "NOT_FOUND",
          "Pengajuan perubahan profil tidak ditemukan.",
        );
      }

      if (request.status !== "pending") {
        throw new ProfileChangeRequestError(
          "NOT_PENDING",
          "Pengajuan perubahan ini sudah diproses sebelumnya.",
        );
      }

      const updatedRequest = await tx.profileChangeRequests.update({
        where: { id: request.id },
        data: {
          status: "rejected",
          rejectionReason: params.rejectionReason,
          reviewedBy: params.reviewerUserId,
          reviewedAt: new Date(),
        },
        select: profileChangeRequestSelect,
      });

      await tx.activityLogs.create({
        data: {
          user_id: params.reviewerUserId,
          module: "profile_change_requests",
          action: "REJECT",
          table_name: "profile_change_requests",
          record_id: request.id,
          old_data: {
            fieldName: request.fieldName,
            value: request.oldValue,
            targetUserId: request.userId,
          },
          new_data: {
            fieldName: request.fieldName,
            proposedValue: request.newValue,
            targetUserId: request.userId,
            status: "rejected",
            rejectionReason: params.rejectionReason,
          },
          details: `Admin menolak perubahan ${request.fieldName}: ${params.rejectionReason}`,
          ...(params.ipAddress ? { ip_address: params.ipAddress } : {}),
          ...(params.userAgent ? { user_agent: params.userAgent } : {}),
        },
      });

      await tx.notifications.create({
        data: {
          user_id: request.userId,
          title: "Pengajuan Perubahan Profil Ditolak",
          message: `Perubahan pada ${request.fieldName} ditolak: ${params.rejectionReason}`,
          is_read: false,
        },
      });

      return updatedRequest;
    });
  }
}
