import type { NotificationEntity } from "#entities/notification.entity";
import type { Prisma, PrismaClient } from "#generated/client";
import { notificationSelect } from "#selects/notification.select";

export class NotificationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(
    data: Prisma.NotificationsUncheckedCreateInput,
  ): Promise<NotificationEntity> {
    return this.prisma.notifications.create({
      data,
      select: notificationSelect,
    });
  }

  async findMany(params: {
    skip?: number;
    take?: number;
    search?: string;
    isRead?: boolean;
    userId?: string;
  }): Promise<[NotificationEntity[], number]> {
    const { skip, take, search, isRead, userId } = params;
    const where: Prisma.NotificationsWhereInput = {
      deleted_at: null,
    };

    if (isRead !== undefined) {
      where.is_read = isRead;
    }

    if (userId) {
      where.user_id = userId;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { message: { contains: search, mode: "insensitive" } },
        {
          users: {
            email: { contains: search, mode: "insensitive" },
          },
        },
        {
          users: {
            profile: {
              some: {
                fullName: { contains: search, mode: "insensitive" },
              },
            },
          },
        },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.notifications.findMany({
        where,
        ...(skip !== undefined ? { skip } : {}),
        ...(take !== undefined ? { take } : {}),
        select: notificationSelect,
        orderBy: { created_at: "desc" },
      }),
      this.prisma.notifications.count({ where }),
    ]);

    return [data, total];
  }

  async getStats(): Promise<{ total: number; unread: number; read: number }> {
    const [total, unread, read] = await Promise.all([
      this.prisma.notifications.count({ where: { deleted_at: null } }),
      this.prisma.notifications.count({
        where: { deleted_at: null, is_read: false },
      }),
      this.prisma.notifications.count({
        where: { deleted_at: null, is_read: true },
      }),
    ]);

    return { total, unread, read };
  }

  async findById(id: string): Promise<NotificationEntity | null> {
    return this.prisma.notifications.findUnique({
      where: { id },
      select: notificationSelect,
    });
  }

  async update(
    id: string,
    data: Prisma.NotificationsUncheckedUpdateInput,
  ): Promise<NotificationEntity> {
    return this.prisma.notifications.update({
      where: { id },
      data,
      select: notificationSelect,
    });
  }

  async delete(id: string): Promise<NotificationEntity> {
    return this.prisma.notifications.delete({
      where: { id },
      select: notificationSelect,
    });
  }

  async markAllAsRead(userId?: string): Promise<{ updatedCount: number }> {
    const result = await this.prisma.notifications.updateMany({
      where: {
        deleted_at: null,
        is_read: false,
        ...(userId ? { user_id: userId } : {}),
      },
      data: {
        is_read: true,
        read_at: new Date(),
      },
    });

    return { updatedCount: result.count };
  }

  async notifyUsers(params: {
    userIds: string[];
    title: string;
    message?: string | undefined;
  }): Promise<number> {
    if (!this.prisma?.notifications?.createMany) return 0;
    const uniqueUserIds = Array.from(
      new Set(params.userIds.filter((id) => Boolean(id))),
    );
    if (uniqueUserIds.length === 0) return 0;

    try {
      const result = await this.prisma.notifications.createMany({
        data: uniqueUserIds.map((userId) => ({
          user_id: userId,
          title: params.title,
          ...(params.message !== undefined ? { message: params.message } : {}),
          is_read: false,
        })),
      });
      return result.count;
    } catch {
      return 0;
    }
  }

  async notifyStudent(
    studentId: string,
    title: string,
    message?: string,
  ): Promise<number> {
    if (!this.prisma?.student?.findFirst) return 0;
    try {
      const student = await this.prisma.student.findFirst({
        where: { id: studentId, deletedAt: null },
        select: { profile: { select: { userId: true } } },
      });
      const userId = student?.profile?.userId;
      if (!userId) return 0;
      return this.notifyUsers({ userIds: [userId], title, message });
    } catch {
      return 0;
    }
  }

  async notifyClassStudents(
    classId: string,
    title: string,
    message?: string,
  ): Promise<number> {
    if (!this.prisma?.classStudent?.findMany) return 0;
    try {
      const enrollments = await this.prisma.classStudent.findMany({
        where: {
          classId,
          deletedAt: null,
          student: { deletedAt: null },
        },
        select: {
          student: {
            select: {
              profile: { select: { userId: true } },
            },
          },
        },
      });
      const userIds = enrollments
        .map((item) => item.student?.profile?.userId)
        .filter((id): id is string => Boolean(id));
      return this.notifyUsers({ userIds, title, message });
    } catch {
      return 0;
    }
  }

  async notifyClassSubjectStudents(
    classSubjectId: string,
    title: string,
    message?: string,
  ): Promise<number> {
    if (!this.prisma?.classSubjects?.findFirst) return 0;
    try {
      const cs = await this.prisma.classSubjects.findFirst({
        where: { id: classSubjectId, deleted_at: null },
        select: { class_id: true },
      });
      if (!cs?.class_id) return 0;
      return this.notifyClassStudents(cs.class_id, title, message);
    } catch {
      return 0;
    }
  }

  async notifyModuleStudents(
    moduleId: string,
    title: string,
    message?: string,
  ): Promise<number> {
    if (!this.prisma?.modules?.findFirst) return 0;
    try {
      const mod = await this.prisma.modules.findFirst({
        where: { id: moduleId, deleted_at: null },
        select: { class_subject_id: true },
      });
      if (!mod?.class_subject_id) return 0;
      return this.notifyClassSubjectStudents(
        mod.class_subject_id,
        title,
        message,
      );
    } catch {
      return 0;
    }
  }
}
