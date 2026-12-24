import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  type BulkCreateExaminationResult,
  type ExaminationPaginationResult,
  ExaminationRepository,
  type ExaminationResponse,
  type ExaminationSearchInput,
  type ExaminationStats,
} from "@repo/shared/infrastructure/repository/examination.repository";
import { NotificationRepository } from "@repo/shared/infrastructure/repository/notification.repository";
import type {
  CreateExaminationDto,
  UpdateExaminationDto,
} from "@repo/shared/schemas/examination.schema";
import { PrismaService } from "../prisma/prisma.service";

interface ExaminationUser {
  sub: string;
}
interface ExaminationQueryInput
  extends Omit<ExaminationSearchInput, "dateFrom" | "dateTo"> {
  page: number;
  limit: number;
  dateFrom?: string | Date | undefined;
  dateTo?: string | Date | undefined;
}

function prismaCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("code" in error))
    return null;
  const code = error.code;
  return typeof code === "string" ? code : null;
}

@Injectable()
export class ExaminationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: ExaminationRepository,
  ) {}

  async create(
    data: CreateExaminationDto,
    user: ExaminationUser,
  ): Promise<ExaminationResponse | BulkCreateExaminationResult> {
    const institutionId = await this.institutionIdFor(user.sub);
    if (data.examinationTypeId)
      await this.requireExaminationType(data.examinationTypeId, institutionId);

    const commonPayload = {
      createdBy: user.sub,
      ...(data.examinationTypeId !== undefined && {
        examinationTypeId: data.examinationTypeId,
      }),
      title: data.title,
      ...(data.description !== undefined && {
        description: data.description,
      }),
      ...(data.examinationDate !== undefined && {
        examinationDate: data.examinationDate
          ? new Date(data.examinationDate)
          : null,
      }),
      ...(data.duration !== undefined && { duration: data.duration }),
      ...(data.maximumScore !== undefined && {
        maximumScore: data.maximumScore,
      }),
    };

    if (data.applyToAllClasses) {
      if (!data.subjectId) {
        throw new BadRequestException(
          "Mata pelajaran wajib dipilih untuk pembuatan massal.",
        );
      }

      const matchingClassSubjects =
        await this.prisma.client.classSubjects.findMany({
          where: {
            deleted_at: null,
            subject_id: data.subjectId,
            class: {
              institution_id: institutionId,
              deleted_at: null,
              ...(data.academicYearId && data.academicYearId !== "all"
                ? { academic_year_id: data.academicYearId }
                : { academic_year: { is_active: true, deleted_at: null } }),
            },
          },
          select: { id: true },
        });

      if (matchingClassSubjects.length === 0) {
        throw new BadRequestException(
          "Tidak ada kelas yang memiliki mata pelajaran tersebut pada tahun ajaran terpilih.",
        );
      }

      try {
        const result = await this.repository.createManyForClassSubjects(
          matchingClassSubjects.map((item) => item.id),
          commonPayload,
        );
        const notifRepo = new NotificationRepository(this.prisma.client);
        for (const item of matchingClassSubjects) {
          await notifRepo.notifyClassSubjectStudents(
            item.id,
            `Ujian Baru: ${data.title}`,
            data.examinationDate
              ? `Jadwal ujian: ${new Date(data.examinationDate).toLocaleDateString("id-ID")}`
              : "Jadwal ujian baru telah ditambahkan.",
          );
        }
        return result;
      } catch (error) {
        throw this.mapPrismaError(error);
      }
    }

    if (!data.classSubjectId) {
      throw new BadRequestException("Mata pelajaran kelas wajib dipilih.");
    }

    await this.requireClassSubject(data.classSubjectId, institutionId);
    try {
      const created = await this.repository.create({
        ...commonPayload,
        classSubjectId: data.classSubjectId,
      });
      const notifRepo = new NotificationRepository(this.prisma.client);
      await notifRepo.notifyClassSubjectStudents(
        data.classSubjectId,
        `Ujian Baru: ${data.title}`,
        data.examinationDate
          ? `Jadwal ujian: ${new Date(data.examinationDate).toLocaleDateString("id-ID")}`
          : "Jadwal ujian baru telah ditambahkan.",
      );
      return created;
    } catch (error) {
      throw this.mapPrismaError(error);
    }
  }

  async findAll(
    query: ExaminationQueryInput,
    user: ExaminationUser,
  ): Promise<ExaminationPaginationResult> {
    const institutionId = await this.institutionIdFor(user.sub);
    if (query.examinationTypeId)
      await this.requireExaminationType(query.examinationTypeId, institutionId);
    const filters: ExaminationSearchInput & { institutionId: string } = {
      institutionId,
      ...(query.search !== undefined && { search: query.search }),
      ...(query.academicYearId !== undefined && {
        academicYearId: query.academicYearId,
      }),
      ...(query.activeAcademicYearsOnly !== undefined && {
        activeAcademicYearsOnly: query.activeAcademicYearsOnly,
      }),
      ...(query.classId !== undefined && { classId: query.classId }),
      ...(query.classSubjectId !== undefined && {
        classSubjectId: query.classSubjectId,
      }),
      ...(query.subjectId !== undefined && { subjectId: query.subjectId }),
      ...(query.examinationTypeId !== undefined && {
        examinationTypeId: query.examinationTypeId,
      }),
      ...(query.status !== undefined && { status: query.status }),
      ...(query.dateFrom !== undefined && {
        dateFrom: new Date(query.dateFrom),
      }),
      ...(query.dateTo !== undefined && { dateTo: new Date(query.dateTo) }),
    };
    return this.repository.findAll(query.page, query.limit, filters);
  }

  async stats(user: ExaminationUser): Promise<ExaminationStats> {
    return this.repository.stats(await this.institutionIdFor(user.sub));
  }

  async findById(
    id: string,
    user: ExaminationUser,
  ): Promise<ExaminationResponse> {
    const examination = await this.repository.findById(
      id,
      await this.institutionIdFor(user.sub),
    );
    if (!examination) throw new NotFoundException("Ujian tidak ditemukan.");
    return examination;
  }

  async update(
    id: string,
    data: UpdateExaminationDto,
    user: ExaminationUser,
  ): Promise<ExaminationResponse> {
    const institutionId = await this.institutionIdFor(user.sub);
    const current = await this.repository.findById(id, institutionId);
    if (!current) throw new NotFoundException("Ujian tidak ditemukan.");
    const classSubjectId = data.classSubjectId ?? current.classSubjectId;
    if (!classSubjectId)
      throw new NotFoundException("Mata pelajaran kelas tidak ditemukan.");
    await this.requireClassSubject(classSubjectId, institutionId);
    if (data.examinationTypeId)
      await this.requireExaminationType(data.examinationTypeId, institutionId);
    try {
      return await this.repository.update(id, institutionId, {
        updatedBy: user.sub,
        ...(data.classSubjectId !== undefined && {
          classSubjectId: data.classSubjectId,
        }),
        ...(data.examinationTypeId !== undefined && {
          examinationTypeId: data.examinationTypeId,
        }),
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
        ...(data.examinationDate !== undefined && {
          examinationDate: data.examinationDate
            ? new Date(data.examinationDate)
            : null,
        }),
        ...(data.duration !== undefined && { duration: data.duration }),
        ...(data.maximumScore !== undefined && {
          maximumScore: data.maximumScore,
        }),
      });
    } catch (error) {
      throw this.mapPrismaError(error);
    }
  }

  async softDelete(
    id: string,
    user: ExaminationUser,
  ): Promise<ExaminationResponse> {
    const institutionId = await this.institutionIdFor(user.sub);
    if (!(await this.repository.findById(id, institutionId)))
      throw new NotFoundException("Ujian tidak ditemukan.");
    try {
      return await this.repository.softDelete(id, institutionId);
    } catch (error) {
      throw this.mapPrismaError(error);
    }
  }

  private async institutionIdFor(userId: string): Promise<string> {
    const profile = await this.prisma.client.profile.findFirst({
      where: { userId, deletedAt: null },
      select: { institutionId: true },
    });
    if (!profile?.institutionId)
      throw new ForbiddenException("Akun tidak memiliki institusi.");
    return profile.institutionId;
  }

  private async requireClassSubject(id: string, institutionId: string) {
    const relation = await this.prisma.client.classSubjects.findFirst({
      where: { id, deleted_at: null, class: { institution_id: institutionId } },
      select: { id: true },
    });
    if (!relation)
      throw new NotFoundException("Mata pelajaran kelas tidak ditemukan.");
  }

  private async requireExaminationType(id: string, institutionId: string) {
    const examinationType = await this.prisma.client.examinationTypes.findFirst(
      {
        where: { id, institution_id: institutionId, deleted_at: null },
        select: { id: true },
      },
    );
    if (!examinationType)
      throw new NotFoundException("Jenis ujian tidak ditemukan.");
  }

  private mapPrismaError(error: unknown): Error {
    const code = prismaCode(error);
    if (code === "P2002") return new ConflictException("Data ujian sudah ada.");
    if (code === "P2003")
      return new BadRequestException("Relasi data ujian tidak valid.");
    return error instanceof Error
      ? error
      : new BadRequestException("Operasi ujian gagal.");
  }
}
