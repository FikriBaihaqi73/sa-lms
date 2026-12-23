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
}
