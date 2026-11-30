import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ClassSubjectsRepository } from "@repo/shared/infrastructure/repository/class-subjects.repository";
import {
  ModuleRepository,
  type ModuleSearchInput,
} from "@repo/shared/infrastructure/repository/module.repository";
import type {
  CreateModuleDto,
  UpdateModuleDto,
} from "@repo/shared/schemas/module.schema";
import { PrismaService } from "../prisma/prisma.service";

interface ModuleUser {
  sub: string;
}

function prismaCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("code" in error))
    return null;
  const code = error.code;
  return typeof code === "string" ? code : null;
}

@Injectable()
export class LearningModuleService {
  private readonly classSubjectsRepository: ClassSubjectsRepository;
  private readonly moduleRepository: ModuleRepository;

  constructor(private readonly prisma: PrismaService) {
    this.classSubjectsRepository = new ClassSubjectsRepository(
      this.prisma.client,
    );
    this.moduleRepository = new ModuleRepository(this.prisma.client);
  }

  async findAll(
    page: number,
    limit: number,
    filters: ModuleSearchInput | undefined,
    user: ModuleUser,
  ) {
    return this.moduleRepository.findAll(
      page,
      limit,
      filters,
      await this.institutionIdFor(user.sub),
    );
  }

  async findOne(id: string, user: ModuleUser) {
    const learningModule = await this.moduleRepository.findById(
      id,
      await this.institutionIdFor(user.sub),
    );
    if (!learningModule)
      throw new NotFoundException("Learning module not found");
    return learningModule;
  }

  async create(dto: CreateModuleDto, user: ModuleUser) {
    const institutionId = await this.institutionIdFor(user.sub);
    await this.ensureClassSubjectExists(dto.class_subject_id, institutionId);
    try {
      return await this.moduleRepository.create(
        {
          class_subject_id: dto.class_subject_id,
          created_by: user.sub,
          title: dto.title,
          ...(dto.description !== undefined
            ? { description: dto.description ?? undefined }
            : {}),
          ...(dto.display_order !== undefined
            ? { display_order: dto.display_order ?? undefined }
            : {}),
          ...(dto.is_published !== undefined
            ? { is_published: dto.is_published ?? undefined }
            : {}),
          ...(dto.is_locked !== undefined
            ? { is_locked: dto.is_locked ?? undefined }
            : {}),
        },
        institutionId,
      );
    } catch (error) {
      throw this.mapPrismaError(error);
    }
  }

  async update(id: string, dto: UpdateModuleDto, user: ModuleUser) {
    const institutionId = await this.institutionIdFor(user.sub);
    await this.findOne(id, user);
    if (dto.class_subject_id !== undefined) {
      await this.ensureClassSubjectExists(dto.class_subject_id, institutionId);
    }
    try {
      return await this.moduleRepository.update(
        id,
        {
          updated_by: user.sub,
          ...(dto.class_subject_id !== undefined
            ? { class_subject_id: dto.class_subject_id }
            : {}),
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description ?? undefined }
            : {}),
          ...(dto.display_order !== undefined
            ? { display_order: dto.display_order ?? undefined }
            : {}),
          ...(dto.is_published !== undefined
            ? { is_published: dto.is_published ?? undefined }
            : {}),
          ...(dto.is_locked !== undefined
            ? { is_locked: dto.is_locked ?? undefined }
            : {}),
        },
        institutionId,
      );
    } catch (error) {
      throw this.mapPrismaError(error);
    }
  }

  async remove(id: string, user: ModuleUser) {
    const institutionId = await this.institutionIdFor(user.sub);
    await this.findOne(id, user);
    try {
      await this.moduleRepository.delete(id, institutionId);
    } catch (error) {
      throw this.mapPrismaError(error);
    }
    return { success: true, id };
  }

  private async ensureClassSubjectExists(
    classSubjectId: string,
    institutionId: string,
  ) {
    const classSubject =
      await this.classSubjectsRepository.findById(classSubjectId, institutionId);
    if (!classSubject)
      throw new NotFoundException("Mata pelajaran kelas tidak ditemukan.");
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

  private mapPrismaError(error: unknown): Error {
    const code = prismaCode(error);
    if (code === "P2002")
      return new ConflictException("Data modul sudah ada.");
    if (code === "P2003")
      return new BadRequestException("Relasi data modul tidak valid.");
    return error instanceof Error
      ? error
      : new BadRequestException("Operasi modul gagal.");
  }
}
