import { Injectable, NotFoundException } from "@nestjs/common";
import { NotificationRepository } from "@repo/shared/infrastructure/repository/notification.repository";
import type {
  CreateNotificationDto,
  NotificationQueryDto,
  UpdateNotificationDto,
} from "@repo/shared/schemas/notification.schema";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class NotificationService {
  private readonly notificationRepository: NotificationRepository;

  constructor(private readonly prisma: PrismaService) {
    this.notificationRepository = new NotificationRepository(
      this.prisma.client,
    );
  }

  async create(data: CreateNotificationDto) {
    return this.notificationRepository.create({
      user_id: data.userId,
      title: data.title,
      ...(data.message !== undefined ? { message: data.message } : {}),
      ...(data.isRead !== undefined ? { is_read: data.isRead } : {}),
      ...(data.readAt !== undefined
        ? { read_at: data.readAt ? new Date(data.readAt) : null }
        : {}),
    });
  }

  async findAll(query: NotificationQueryDto) {
    const { page, limit, search, isRead, userId } = query;
    const skip = (page - 1) * limit;

    const [data, total] = await this.notificationRepository.findMany({
      skip,
      take: limit,
      ...(search !== undefined ? { search } : {}),
      ...(isRead !== undefined ? { isRead } : {}),
      ...(userId !== undefined ? { userId } : {}),
    });

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  async getStats() {
    return this.notificationRepository.getStats();
  }

  async markAllAsRead(userId?: string) {
    return this.notificationRepository.markAllAsRead(userId);
  }

  async findOne(id: string) {
    const notification = await this.notificationRepository.findById(id);
    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }
    return notification;
  }

  async update(id: string, data: UpdateNotificationDto) {
    await this.findOne(id);

    const nextReadAt =
      data.readAt !== undefined
        ? data.readAt
          ? new Date(data.readAt)
          : null
        : data.isRead === true
          ? new Date()
          : data.isRead === false
            ? null
            : undefined;

    return this.notificationRepository.update(id, {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.message !== undefined ? { message: data.message } : {}),
      ...(data.isRead !== undefined ? { is_read: data.isRead } : {}),
      ...(nextReadAt !== undefined ? { read_at: nextReadAt } : {}),
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.notificationRepository.delete(id);
  }
}
