import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ModuleRepository } from "@repo/shared/infrastructure/repository/module.repository";
import {
  ModuleContentRepository,
  type ModuleContentSearchInput,
} from "@repo/shared/infrastructure/repository/module-content.repository";
import type {
  CreateModuleContentDto,
  UpdateModuleContentDto,
} from "@repo/shared/schemas/module-content.schema";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ModuleContentService {
  private readonly moduleContentRepository: ModuleContentRepository;
  private readonly moduleRepository: ModuleRepository;

  constructor(private readonly prisma: PrismaService) {
    this.moduleContentRepository = new ModuleContentRepository(
      this.prisma.client,
    );
    this.moduleRepository = new ModuleRepository(this.prisma.client);
  }

  async findAll(
    page: number,
    limit: number,
    filters: ModuleContentSearchInput,
    userId: string,
  ) {
    const institutionId = await this.institutionIdFor(userId);
    if (filters?.moduleId)
      await this.ensureModuleExists(filters.moduleId, institutionId);
    return this.moduleContentRepository.findAll(page, limit, {
      ...filters,
      ...(institutionId !== undefined ? { institution_id: institutionId } : {}),
    });
  }

  async findOne(id: string, userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    const moduleContent = await this.moduleContentRepository.findById(
      id,
      institutionId,
    );
    if (!moduleContent) throw new NotFoundException("Bab tidak ditemukan");
    return moduleContent;
  }

  async create(dto: CreateModuleContentDto, userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    await this.ensureModuleExists(dto.moduleId, institutionId);
    const existingContents = await this.moduleContentRepository.findByModuleId(
      dto.moduleId,
      institutionId,
    );
    const sortOrder =
      dto.sortOrder ??
      Math.max(
        0,
        ...existingContents.map((content) => content.sortOrder ?? 0),
      ) + 1;
    return this.moduleContentRepository.create({
      moduleId: dto.moduleId,
      title: dto.title,
      contentType: dto.contentType,
      ...(dto.content !== undefined
        ? { content: dto.content ?? undefined }
        : {}),
      ...(dto.fileId !== undefined ? { fileId: dto.fileId ?? undefined } : {}),
      sortOrder,
    });
  }

  async update(id: string, dto: UpdateModuleContentDto, userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    await this.findOne(id, userId);
    if (dto.moduleId !== undefined)
      await this.ensureModuleExists(dto.moduleId, institutionId);
    return this.moduleContentRepository.update(id, {
      ...(dto.moduleId !== undefined ? { moduleId: dto.moduleId } : {}),
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.contentType !== undefined
        ? { contentType: dto.contentType }
        : {}),
      ...(dto.content !== undefined
        ? { content: dto.content ?? undefined }
        : {}),
      ...(dto.fileId !== undefined ? { fileId: dto.fileId ?? undefined } : {}),
      ...(dto.sortOrder !== undefined
        ? { sortOrder: dto.sortOrder ?? undefined }
        : {}),
    });
  }

  async remove(id: string, userId: string) {
    await this.findOne(id, userId);
    await this.moduleContentRepository.delete(id);
    return { success: true, id };
  }

  private async ensureModuleExists(moduleId: string, institutionId: string) {
    const learningModule = await this.moduleRepository.findById(
      moduleId,
      institutionId,
    );
    if (!learningModule) throw new NotFoundException("Buku tidak ditemukan");
  }

  private async institutionIdFor(userId: string): Promise<string> {
    const profile = await this.prisma.client.profile.findFirst({
      where: { userId, deletedAt: null },
      select: { institutionId: true },
    });
    if (!profile) throw new ForbiddenException("Akses institusi diperlukan");
    return profile.institutionId;
  }
}
