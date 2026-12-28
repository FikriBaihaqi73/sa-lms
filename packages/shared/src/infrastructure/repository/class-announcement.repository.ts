import type { Prisma, PrismaClient } from "#generated/client";
import {
  type ClassAnnouncementEntity,
  classAnnouncementSelect,
} from "#selects/class-announcement.select";

export interface CreateClassAnnouncementInput {
  classId: string;
  title: string;
  content?: string;
}

export interface UpdateClassAnnouncementInput {
  classId?: string;
  title?: string;
  content?: string;
}

export class ClassAnnouncementRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(
    data: CreateClassAnnouncementInput,
  ): Promise<ClassAnnouncementEntity> {
    return this.prisma.classAnnouncement.create({
      data: {
        classId: data.classId,
        title: data.title,

        ...(data.content !== undefined && {
          content: data.content,
        }),
      },
      select: classAnnouncementSelect,
    });
  }

  async findById(
    id: string,
    institutionId: string,
  ): Promise<ClassAnnouncementEntity | null> {
    return this.prisma.classAnnouncement.findFirst({
      where: {
        id,
        deletedAt: null,
        class: { institution_id: institutionId, deleted_at: null },
      },
      select: classAnnouncementSelect,
    });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    search?: string;
    classId?: string;
    institutionId: string;
  }): Promise<{ data: ClassAnnouncementEntity[]; meta: { total: number } }> {
    const { skip, take, search, classId, institutionId } = params;

    const whereInput: Prisma.ClassAnnouncementWhereInput = {
      deletedAt: null,
      class: { institution_id: institutionId, deleted_at: null },
      ...(classId ? { classId } : {}),
      ...(search && {
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { content: { contains: search, mode: "insensitive" } },
        ],
      }),
    };

    const [data, total] = await Promise.all([
      this.prisma.classAnnouncement.findMany({
        where: whereInput,
        ...(skip !== undefined && { skip }),
        ...(take !== undefined && { take }),
        orderBy: {
          createdAt: "desc",
        },
        select: classAnnouncementSelect,
      }),
      this.prisma.classAnnouncement.count({
        where: whereInput,
      }),
    ]);

    return {
      data,
      meta: {
        total,
      },
    };
  }

  async findByClassId(
    classId: string,
    institutionId: string,
  ): Promise<ClassAnnouncementEntity[]> {
    return this.prisma.classAnnouncement.findMany({
      where: {
        classId,
        deletedAt: null,
        class: { institution_id: institutionId, deleted_at: null },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: classAnnouncementSelect,
    });
  }

  async update(
    id: string,
    institutionId: string,
    data: UpdateClassAnnouncementInput,
  ): Promise<ClassAnnouncementEntity | null> {
    const result = await this.prisma.classAnnouncement.updateMany({
      where: {
        id,
        deletedAt: null,
        class: { institution_id: institutionId, deleted_at: null },
      },
      data: {
        ...(data.classId !== undefined && { classId: data.classId }),
        ...(data.title !== undefined && {
          title: data.title,
        }),

        ...(data.content !== undefined && {
          content: data.content,
        }),
      },
    });
    return result.count ? this.findById(id, institutionId) : null;
  }

  async stats(institutionId: string, since: Date) {
    const scope: Prisma.ClassAnnouncementWhereInput = {
      deletedAt: null,
      class: { institution_id: institutionId, deleted_at: null },
    };
    const [total, thisWeek, classesReached, classes] = await Promise.all([
      this.prisma.classAnnouncement.count({ where: scope }),
      this.prisma.classAnnouncement.count({
        where: { ...scope, createdAt: { gte: since } },
      }),
      this.prisma.classes.count({
        where: {
          institution_id: institutionId,
          deleted_at: null,
          classAnnouncements: { some: { deletedAt: null } },
        },
      }),
      this.prisma.classes.count({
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

  async delete(id: string, institutionId: string): Promise<number> {
    const result = await this.prisma.classAnnouncement.updateMany({
      where: {
        id,
        deletedAt: null,
        class: { institution_id: institutionId, deleted_at: null },
      },
      data: {
        deletedAt: new Date(),
      },
    });
    return result.count;
  }
}
