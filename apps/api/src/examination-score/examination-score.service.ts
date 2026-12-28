import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ExaminationScoreRepository } from "@repo/shared/infrastructure/repository/examination-score.repository";
import { NotificationRepository } from "@repo/shared/infrastructure/repository/notification.repository";
import type {
  CreateExaminationScoreDto,
  ExaminationScoreParticipantQueryDto,
  ExaminationScoreSummaryQueryDto,
  UpdateExaminationScoreDto,
} from "@repo/shared/schemas/examination-score.schema";
import { PrismaService } from "../prisma/prisma.service";

interface AuthenticatedUser {
  sub: string;
}

function prismaCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("code" in error))
    return null;
  const code = error.code;
  return typeof code === "string" ? code : null;
}

@Injectable()
export class ExaminationScoreService {
  private readonly repository: ExaminationScoreRepository;
  private readonly notificationRepository: NotificationRepository;

  constructor(private readonly prisma: PrismaService) {
    this.repository = new ExaminationScoreRepository(this.prisma.client);
    this.notificationRepository = new NotificationRepository(
      this.prisma.client,
    );
  }

  async findAll(
    _page = 1,
    _limit = 10,
    _search: string | undefined,
    user: AuthenticatedUser,
  ) {
    return this.repository.findAll(await this.institutionIdFor(user.sub));
  }

  async findExaminationSummaries(
    query: ExaminationScoreSummaryQueryDto,
    user: AuthenticatedUser,
  ) {
    const filters = {
      institutionId: await this.institutionIdFor(user.sub),
      page: query.page,
      limit: query.limit,
      status: query.status,
      ...(query.search ? { search: query.search } : {}),
      ...(query.academicYearId ? { academicYearId: query.academicYearId } : {}),
      ...(query.classId ? { classId: query.classId } : {}),
      ...(query.subjectId ? { subjectId: query.subjectId } : {}),
    };
    return this.repository.findExaminationSummaries(filters);
  }

  async findExaminationParticipants(
    examinationId: string,
    query: ExaminationScoreParticipantQueryDto,
    user: AuthenticatedUser,
  ) {
    const filters = {
      institutionId: await this.institutionIdFor(user.sub),
      page: query.page,
      limit: query.limit,
      status: query.status,
      ...(query.search ? { search: query.search } : {}),
    };
    const result = await this.repository.findExaminationParticipants(
      examinationId,
      filters,
    );
    if (!result) throw new NotFoundException("Ujian tidak ditemukan.");
    return result;
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const score = await this.repository.findByIdScoped(
      id,
      await this.institutionIdFor(user.sub),
    );
    if (!score) throw new NotFoundException("Nilai ujian tidak ditemukan.");
    return score;
  }

  async findByExamination(examinationId: string, user: AuthenticatedUser) {
    const institutionId = await this.institutionIdFor(user.sub);
    await this.requireExamination(examinationId, institutionId);
    return this.repository.findByExaminationScoped(
      examinationId,
      institutionId,
    );
  }

  async findByStudent(studentId: string, user: AuthenticatedUser) {
    return this.repository.findByStudentScoped(
      studentId,
      await this.institutionIdFor(user.sub),
    );
  }

  async create(dto: CreateExaminationScoreDto, user: AuthenticatedUser) {
    const institutionId = await this.institutionIdFor(user.sub);
    const examination = await this.prisma.client.examinations.findFirst({
      where: {
        id: dto.examinationId,
        deletedAt: null,
        classSubject: { class: { institution_id: institutionId } },
      },
      select: {
        id: true,
        classSubject: { select: { class: { select: { id: true } } } },
      },
    });
    if (!examination) throw new NotFoundException("Ujian tidak ditemukan.");
    const student = await this.prisma.client.student.findFirst({
      where: {
        id: dto.studentId,
        deletedAt: null,
        profile: { institutionId, deletedAt: null },
      },
      select: { id: true },
    });
    if (!student) throw new NotFoundException("Siswa tidak ditemukan.");
    const classId = examination.classSubject?.class.id;
    const membership = classId
      ? await this.prisma.client.classStudent.findFirst({
          where: { classId, studentId: dto.studentId, deletedAt: null },
          select: { id: true },
        })
      : null;
    if (!membership)
      throw new BadRequestException(
        "Siswa tidak terdaftar di kelas ujian ini.",
      );
    if (
      await this.repository.findByExaminationAndStudent(
        dto.examinationId,
        dto.studentId,
      )
    )
      throw new ConflictException("Nilai untuk siswa dan ujian ini sudah ada.");
    try {
      const created = await this.repository.create({
        examinationId: dto.examinationId,
        studentId: dto.studentId,
        ...(dto.score !== undefined ? { score: dto.score } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        gradedBy: user.sub,
        gradedAt: new Date(),
      });
      if (created.score !== null && created.score !== undefined) {
        await this.notificationRepository.notifyStudent(
          dto.studentId,
          "Nilai Ujian Tersedia",
          `Skor ujian Anda telah dinilai: ${Number(created.score)}`,
        );
      }
      return created;
    } catch (error) {
      throw this.mapPrismaError(error);
    }
  }

  async update(
    id: string,
    dto: UpdateExaminationScoreDto,
    user: AuthenticatedUser,
  ) {
    const existing = await this.findOne(id, user);
    try {
      const updated = await this.repository.update(id, {
        ...(dto.score !== undefined ? { score: dto.score } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        gradedBy: user.sub,
        gradedAt: new Date(),
      });
      if (dto.score !== undefined && updated.score !== null) {
        await this.notificationRepository.notifyStudent(
          updated.studentId ?? existing.studentId,
          "Nilai Ujian Diperbarui",
          `Skor ujian Anda diperbarui menjadi ${Number(updated.score)}`,
        );
      }
      return updated;
    } catch (error) {
      throw this.mapPrismaError(error);
    }
  }

  async remove(id: string, user: AuthenticatedUser) {
    await this.findOne(id, user);
    try {
      await this.repository.delete(id);
      return { success: true, id };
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
      throw new ForbiddenException(
        "Akses ditolak: akun tidak memiliki institusi.",
      );
    return profile.institutionId;
  }

  private async requireExamination(
    examinationId: string,
    institutionId: string,
  ) {
    const examination = await this.prisma.client.examinations.findFirst({
      where: {
        id: examinationId,
        deletedAt: null,
        classSubject: { class: { institution_id: institutionId } },
      },
      select: { id: true },
    });
    if (!examination) throw new NotFoundException("Ujian tidak ditemukan.");
  }

  private mapPrismaError(error: unknown): Error {
    const code = prismaCode(error);
    if (code === "P2002")
      return new ConflictException(
        "Nilai untuk siswa dan ujian ini sudah ada.",
      );
    if (code === "P2003")
      return new BadRequestException("Relasi ujian atau siswa tidak valid.");
    return error instanceof Error
      ? error
      : new BadRequestException("Gagal menyimpan nilai ujian.");
  }
}
