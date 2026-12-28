import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  ProfileChangeRequestError,
  ProfileChangeRequestRepository,
} from "@repo/shared/infrastructure/repository/profile-change-request.repository";
import {
  type ApproveProfileChangeRequestDto,
  type CreateProfileChangeRequestDto,
  type ProfileChangeRequestQueryDto,
  type RejectProfileChangeRequestDto,
  STUDENT_PROFILE_FIELD_RULES,
  type StudentProfileFieldName,
  validateProfileFieldValue,
} from "@repo/shared/schemas/profile-change-request.schema";
import { PrismaService } from "../prisma/prisma.service";

interface RequestMeta {
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

@Injectable()
export class ProfileChangeRequestService {
  private readonly repository: ProfileChangeRequestRepository;

  constructor(private readonly prisma: PrismaService) {
    this.repository = new ProfileChangeRequestRepository(this.prisma.client);
  }

  private async getActorContext(userId: string) {
    const profile = await this.prisma.client.profile.findFirst({
      where: { userId, deletedAt: null },
      select: {
        id: true,
        userId: true,
        institutionId: true,
        fullName: true,
        identityNumber: true,
        gender: true,
        birthPlace: true,
        birthDate: true,
        address: true,
        phoneNumber: true,
        email: true,
        photoUrl: true,
        role: { select: { id: true, name: true } },
        student: {
          select: {
            id: true,
            studentNumber: true,
            departmentId: true,
            classStudents: {
              where: { deletedAt: null },
              orderBy: { createdAt: "desc" },
              take: 1,
              select: {
                classId: true,
                classes: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    if (!profile?.institutionId) {
      throw new ForbiddenException("Akses institusi diperlukan.");
    }

    return profile;
  }

  private async assertApprovalPermission(userId: string, roleId: string) {
    const profile = await this.getActorContext(userId);
    const roleName = profile.role?.name?.trim().toLowerCase();
    if (roleName !== "admin" && roleName !== "superadmin") {
      throw new ForbiddenException(
        "Hanya admin institusi yang berwenang menyetujui atau menolak perubahan.",
      );
    }

    // Cek apakah role memiliki permission khusus yang didefinisikan di role_permissions (jika ada)
    const explicitPermissions =
      await this.prisma.client.rolePermission.findMany({
        where: { roleId, deletedAt: null },
        select: { permission: { select: { name: true, module: true } } },
      });

    if (explicitPermissions.length > 0) {
      const names = new Set(
        explicitPermissions.map((item) => item.permission.name.toLowerCase()),
      );
      const hasApprovePerm =
        names.has("profile_change:approve") ||
        names.has("profile:approve") ||
        names.has("profile:manage") ||
        names.has("*");
      const hasAnyProfilePerm = Array.from(names).some((c) =>
        c.startsWith("profile"),
      );
      if (hasAnyProfilePerm && !hasApprovePerm) {
        throw new ForbiddenException(
          "Peran Anda tidak memiliki izin persetujuan perubahan profil.",
        );
      }
    }

    return profile;
  }

  private resolveCurrentFieldValue(
    actor: Awaited<ReturnType<ProfileChangeRequestService["getActorContext"]>>,
    fieldName: StudentProfileFieldName,
  ): string | null {
    switch (fieldName) {
      case "fullName":
        return actor.fullName ?? null;
      case "identityNumber":
        return actor.identityNumber ?? null;
      case "gender":
        return actor.gender ?? null;
      case "birthPlace":
        return actor.birthPlace ?? null;
      case "birthDate":
        return actor.birthDate
          ? actor.birthDate.toISOString().slice(0, 10)
          : null;
      case "address":
        return actor.address ?? null;
      case "phoneNumber":
        return actor.phoneNumber ?? null;
      case "email":
        return actor.email ?? null;
      case "photoUrl":
        return actor.photoUrl ?? null;
      case "studentNumber":
        return actor.student?.studentNumber ?? null;
      case "departmentId":
        return actor.student?.departmentId ?? null;
      case "classId":
        return actor.student?.classStudents?.[0]?.classId ?? null;
      default:
        return null;
    }
  }

  async getMyOverview(userId: string) {
    const actor = await this.getActorContext(userId);
    const [requests, departments, classes] = await Promise.all([
      this.repository.findAll(1, 50, {
        institutionId: actor.institutionId,
        userId,
      }),
      this.prisma.client.departments.findMany({
        where: { institution_id: actor.institutionId, deleted_at: null },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      this.prisma.client.classes.findMany({
        where: { institution_id: actor.institutionId, deleted_at: null },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);

    const currentClass = actor.student?.classStudents?.[0]?.classes ?? null;

    return {
      rules: Object.values(STUDENT_PROFILE_FIELD_RULES),
      requests: requests.data,
      options: {
        departments,
        classes,
      },
      studentProfile: {
        profileId: actor.id,
        studentId: actor.student?.id ?? null,
        institutionId: actor.institutionId,
        roleName: actor.role?.name ?? "student",
        fullName: actor.fullName,
        identityNumber: actor.identityNumber,
        gender: actor.gender,
        birthPlace: actor.birthPlace,
        birthDate: actor.birthDate
          ? actor.birthDate.toISOString().slice(0, 10)
          : null,
        address: actor.address,
        phoneNumber: actor.phoneNumber,
        email: actor.email,
        photoUrl: actor.photoUrl,
        studentNumber: actor.student?.studentNumber ?? null,
        departmentId: actor.student?.departmentId ?? null,
        departmentName:
          departments.find((d) => d.id === actor.student?.departmentId)?.name ??
          null,
        classId: currentClass?.id ?? null,
        className: currentClass?.name ?? null,
      },
    };
  }

  async createMyRequest(
    userId: string,
    dto: CreateProfileChangeRequestDto,
    meta: RequestMeta = {},
  ) {
    const actor = await this.getActorContext(userId);
    const rule = STUDENT_PROFILE_FIELD_RULES[dto.fieldName];

    if (!rule || !rule.editable) {
      throw new ForbiddenException(
        `Field ${dto.fieldName} tidak diizinkan untuk diubah.`,
      );
    }

    const validation = validateProfileFieldValue(dto.fieldName, dto.newValue);
    if (!validation.valid) {
      throw new BadRequestException(validation.error ?? "Nilai tidak valid.");
    }

    const isAcademicField =
      dto.fieldName === "studentNumber" ||
      dto.fieldName === "departmentId" ||
      dto.fieldName === "classId";
    if (isAcademicField && !actor.student?.id) {
      throw new BadRequestException(
        "Akun Anda belum terhubung dengan data siswa.",
      );
    }

    // Validasi relasi institusi sebelum membuat pengajuan
    if (dto.fieldName === "departmentId") {
      const dept = await this.prisma.client.departments.findFirst({
        where: {
          id: validation.normalized,
          institution_id: actor.institutionId,
          deleted_at: null,
        },
        select: { id: true },
      });
      if (!dept) {
        throw new NotFoundException(
          "Jurusan tidak ditemukan di institusi Anda.",
        );
      }
    }

    if (dto.fieldName === "classId") {
      const cls = await this.prisma.client.classes.findFirst({
        where: {
          id: validation.normalized,
          institution_id: actor.institutionId,
          deleted_at: null,
        },
        select: { id: true },
      });
      if (!cls) {
        throw new NotFoundException("Kelas tidak ditemukan di institusi Anda.");
      }
    }

    const oldValue = this.resolveCurrentFieldValue(actor, dto.fieldName);
    if (oldValue === validation.normalized) {
      throw new BadRequestException(
        "Nilai baru sama dengan data yang sedang aktif saat ini.",
      );
    }

    // Cegah pengajuan ganda pada field yang masih berstatus Pending
    const existingPending = await this.repository.findPendingByUserAndField(
      userId,
      dto.fieldName,
    );
    if (existingPending) {
      throw new ConflictException(
        `Masih ada pengajuan perubahan ${rule.label} yang berstatus Pending.`,
      );
    }

    // Validasi edit limit dalam window hari
    const recentCount = await this.repository.countRecentEditsByUserAndField(
      userId,
      dto.fieldName,
      rule.windowDays,
    );
    if (recentCount >= rule.maxEditsPerWindow) {
      throw new BadRequestException(
        `Batas pengajuan perubahan ${rule.label} (${rule.maxEditsPerWindow}x per ${rule.windowDays} hari) telah tercapai.`,
      );
    }

    // Jika field tidak butuh persetujuan admin, langsung terapkan secara atomic + log aktivitas
    if (!rule.requiresApproval) {
      const result = await this.prisma.client.$transaction(async (tx) => {
        if (dto.fieldName === "birthDate") {
          await tx.profile.update({
            where: { id: actor.id },
            data: { birthDate: new Date(validation.normalized) },
          });
        } else {
          await tx.profile.update({
            where: { id: actor.id },
            data: { [dto.fieldName]: validation.normalized },
          });
        }

        const record = await tx.profileChangeRequests.create({
          data: {
            institutionId: actor.institutionId,
            userId,
            profileId: actor.id,
            ...(actor.student?.id ? { studentId: actor.student.id } : {}),
            fieldName: dto.fieldName,
            oldValue,
            newValue: validation.normalized,
            reason: dto.reason,
            status: "approved",
            reviewedBy: userId,
            reviewedAt: new Date(),
          },
        });

        await tx.activityLogs.create({
          data: {
            user_id: userId,
            module: "profile_change_requests",
            action: "SELF_UPDATE",
            table_name: "profiles",
            record_id: actor.id,
            old_data: { fieldName: dto.fieldName, value: oldValue },
            new_data: {
              fieldName: dto.fieldName,
              value: validation.normalized,
            },
            details: `Siswa memperbarui ${rule.label} secara langsung`,
            ...(meta.ipAddress ? { ip_address: meta.ipAddress } : {}),
            ...(meta.userAgent ? { user_agent: meta.userAgent } : {}),
          },
        });

        return record;
      });

      return result;
    }

    // Mekanisme Pending Approval: simpan ke profile_change_requests, data lama tetap aktif
    const created = await this.repository.create({
      institutionId: actor.institutionId,
      userId,
      profileId: actor.id,
      studentId: actor.student?.id ?? null,
      fieldName: dto.fieldName,
      oldValue,
      newValue: validation.normalized,
      reason: dto.reason,
      status: "pending",
    });

    await this.prisma.client.activityLogs.create({
      data: {
        user_id: userId,
        module: "profile_change_requests",
        action: "REQUEST_CHANGE",
        table_name: "profile_change_requests",
        record_id: created.id,
        old_data: { fieldName: dto.fieldName, value: oldValue },
        new_data: {
          fieldName: dto.fieldName,
          proposedValue: validation.normalized,
          status: "pending",
        },
        details: `Siswa mengajukan perubahan ${rule.label}: ${dto.reason}`,
        ...(meta.ipAddress ? { ip_address: meta.ipAddress } : {}),
        ...(meta.userAgent ? { user_agent: meta.userAgent } : {}),
      },
    });

    return created;
  }

  async findAllForAdmin(userId: string, query: ProfileChangeRequestQueryDto) {
    const actor = await this.getActorContext(userId);
    await this.assertApprovalPermission(userId, actor.role.id);

    return this.repository.findAll(query.page, query.limit, {
      institutionId: actor.institutionId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.fieldName ? { fieldName: query.fieldName } : {}),
      ...(query.search ? { search: query.search } : {}),
    });
  }

  async approve(
    id: string,
    reviewerUserId: string,
    dto: ApproveProfileChangeRequestDto,
    meta: RequestMeta = {},
  ) {
    const actor = await this.getActorContext(reviewerUserId);
    await this.assertApprovalPermission(reviewerUserId, actor.role.id);

    try {
      return await this.repository.approveAtomically({
        requestId: id,
        reviewerUserId,
        institutionId: actor.institutionId,
        ...(dto.note ? { note: dto.note } : {}),
        ...(meta.ipAddress ? { ipAddress: meta.ipAddress } : {}),
        ...(meta.userAgent ? { userAgent: meta.userAgent } : {}),
      });
    } catch (error) {
      throw this.mapRepositoryError(error);
    }
  }

  async reject(
    id: string,
    reviewerUserId: string,
    dto: RejectProfileChangeRequestDto,
    meta: RequestMeta = {},
  ) {
    const actor = await this.getActorContext(reviewerUserId);
    await this.assertApprovalPermission(reviewerUserId, actor.role.id);

    try {
      return await this.repository.rejectAtomically({
        requestId: id,
        reviewerUserId,
        institutionId: actor.institutionId,
        rejectionReason: dto.rejectionReason,
        ...(meta.ipAddress ? { ipAddress: meta.ipAddress } : {}),
        ...(meta.userAgent ? { userAgent: meta.userAgent } : {}),
      });
    } catch (error) {
      throw this.mapRepositoryError(error);
    }
  }

  private mapRepositoryError(error: unknown): Error {
    if (error instanceof ProfileChangeRequestError) {
      if (error.code === "NOT_FOUND") {
        return new NotFoundException(error.message);
      }
      if (error.code === "NOT_PENDING" || error.code === "CONFLICT") {
        return new ConflictException(error.message);
      }
      return new BadRequestException(error.message);
    }
    return error instanceof Error
      ? error
      : new BadRequestException("Gagal memproses pengajuan perubahan profil.");
  }
}
