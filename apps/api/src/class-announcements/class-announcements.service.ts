import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ClassAnnouncementRepository } from "@repo/shared/infrastructure/repository/class-announcement.repository";
import { NotificationRepository } from "@repo/shared/infrastructure/repository/notification.repository";
import type {
  ClassAnnouncementSearchDto,
  CreateClassAnnouncementDto,
  UpdateClassAnnouncementDto,
} from "@repo/shared/schemas/class-announcement.schema";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class ClassAnnouncementsService {
  private repository: ClassAnnouncementRepository;
  private notificationRepository: NotificationRepository;

  constructor(private readonly prisma: PrismaService) {
    this.repository = new ClassAnnouncementRepository(this.prisma.client);
    this.notificationRepository = new NotificationRepository(
      this.prisma.client,
    );
  }

  private async institutionIdFor(userId: string): Promise<string> {
    const profile = await this.prisma.client.profile.findFirst({
      where: { userId, deletedAt: null },
      select: { institutionId: true },
    });
    if (!profile)
      throw new ForbiddenException("Institution access is required");
    return profile.institutionId;
  }

  private async assertClassInInstitution(
    classId: string,
    institutionId: string,
  ) {
    const classEntity = await this.prisma.client.classes.findFirst({
      where: { id: classId, institution_id: institutionId, deleted_at: null },
      select: { id: true },
    });
    if (!classEntity) throw new NotFoundException("Class not found");
  }

  async create(dto: CreateClassAnnouncementDto, userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    await this.assertClassInInstitution(dto.classId, institutionId);
    const created = await this.repository.create({
      classId: dto.classId,
      title: dto.title,
      ...(dto.content !== undefined ? { content: dto.content } : {}),
    });
    await this.notificationRepository.notifyClassStudents(
      dto.classId,
      `Pengumuman Kelas: ${dto.title}`,
      dto.content,
    );
    return created;
  }

  async findAll(query: ClassAnnouncementSearchDto, userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    if (query.classId !== undefined) {
      await this.assertClassInInstitution(query.classId, institutionId);
    }
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;
    const result = await this.repository.findAll({
      skip,
      take: limit,
      institutionId,
      ...(query.search !== undefined ? { search: query.search } : {}),
      ...(query.classId !== undefined ? { classId: query.classId } : {}),
    });
    return {
      data: result.data,
      meta: {
        totalData: result.meta.total,
        totalPages: Math.ceil(result.meta.total / limit),
        currentPage: page,
        perPage: limit,
      },
    };
  }

  async stats(userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    const scope = {
      deletedAt: null,
      class: { institution_id: institutionId, deleted_at: null },
    };
    const [total, thisWeek, classesReached, classes] = await Promise.all([
      this.prisma.client.classAnnouncement.count({ where: scope }),
      this.prisma.client.classAnnouncement.count({
        where: {
          ...scope,
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
      this.prisma.client.classes.count({
        where: {
          institution_id: institutionId,
          deleted_at: null,
          classAnnouncements: { some: { deletedAt: null } },
        },
      }),
      this.prisma.client.classes.count({
        where: { institution_id: institutionId, deleted_at: null },
      }),
    ]);
    return {
      total,
      classesReached,
      thisWeek,
      classesWithoutAnnouncements: Math.max(0, classes - classesReached),
    };
  }

  async findById(id: string, userId: string) {
    const classAnnouncement = await this.repository.findById(
      id,
      await this.institutionIdFor(userId),
    );
    if (!classAnnouncement) {
      throw new NotFoundException(`Class Announcement with ID ${id} not found`);
    }
    return classAnnouncement;
  }

  async update(id: string, dto: UpdateClassAnnouncementDto, userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    const classAnnouncement = await this.repository.findById(id, institutionId);
    if (!classAnnouncement)
      throw new NotFoundException("Class Announcement not found");
    if (dto.classId !== undefined)
      await this.assertClassInInstitution(dto.classId, institutionId);

    const updated = await this.repository.update(
      classAnnouncement.id,
      institutionId,
      {
        ...(dto.classId !== undefined ? { classId: dto.classId } : {}),
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.content !== undefined ? { content: dto.content } : {}),
      },
    );
    if (!updated) throw new NotFoundException("Class Announcement not found");
    return updated;
  }

  async remove(id: string, userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    const deleted = await this.repository.delete(id, institutionId);
    if (!deleted) throw new NotFoundException("Class Announcement not found");
    return { success: true, id };
  }
}
