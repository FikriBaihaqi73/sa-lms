import { Injectable, NotFoundException } from "@nestjs/common";
import { AssignmentRepository } from "@repo/shared/infrastructure/repository/assignment.repository";
import { AssignmentTypeRepository } from "@repo/shared/infrastructure/repository/assignment-type.repository";
import { ModuleRepository } from "@repo/shared/infrastructure/repository/module.repository";
import { NotificationRepository } from "@repo/shared/infrastructure/repository/notification.repository";
import { StudentGradeRepository } from "@repo/shared/infrastructure/repository/student-grade.repository";
import type {
  CreateAssignmentDto,
  UpdateAssignmentDto,
} from "@repo/shared/schemas/assignment.schema";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AssignmentService {
  private readonly assignmentRepository: AssignmentRepository;
  private readonly assignmentTypeRepository: AssignmentTypeRepository;
  private readonly moduleRepository: ModuleRepository;
  private readonly notificationRepository: NotificationRepository;
  private readonly studentGradeRepository: StudentGradeRepository;

  constructor(private readonly prisma: PrismaService) {
    const client = this.prisma.client;
    this.assignmentRepository = new AssignmentRepository(client);
    this.assignmentTypeRepository = new AssignmentTypeRepository(client);
    this.moduleRepository = new ModuleRepository(client);
    this.notificationRepository = new NotificationRepository(client);
    this.studentGradeRepository = new StudentGradeRepository(client);
  }

  findAll(page = 1, limit = 10, search?: string) {
    return this.assignmentRepository.findAll(page, limit, { search });
  }

  async findOne(id: string) {
    const assignment = await this.assignmentRepository.findById(id);
    if (!assignment) {
      throw new NotFoundException("Assignment not found");
    }
    return assignment;
  }

  async create(dto: CreateAssignmentDto) {
    await this.validateType(dto.module_id, dto.assignment_type_id);

    const created = await this.assignmentRepository.create({
      module_id: dto.module_id,
      assignment_type_id: dto.assignment_type_id,
      title: dto.title,
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.due_date !== undefined && {
        due_date: dto.due_date ? new Date(dto.due_date) : null,
      }),
      ...(dto.max_score !== undefined && { max_score: dto.max_score }),
    });
    await this.studentGradeRepository.syncByModuleId(dto.module_id);
    await this.notificationRepository.notifyModuleStudents(
      dto.module_id,
      `Tugas Baru: ${dto.title}`,
      dto.due_date
        ? `Batas pengumpulan: ${new Date(dto.due_date).toLocaleDateString("id-ID")}`
        : "Tugas baru telah tersedia untuk dikerjakan.",
    );
    return created;
  }

  async update(id: string, dto: UpdateAssignmentDto) {
    const current = await this.findOne(id);
    if (dto.module_id !== undefined || dto.assignment_type_id !== undefined) {
      await this.validateType(
        dto.module_id ?? current.module_id,
        dto.assignment_type_id ?? current.assignment_type_id,
      );
    }
    const updated = await this.assignmentRepository.update(id, {
      ...(dto.module_id !== undefined && { module_id: dto.module_id }),
      ...(dto.assignment_type_id !== undefined && {
        assignment_type_id: dto.assignment_type_id,
      }),
      ...(dto.title !== undefined && { title: dto.title }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.due_date !== undefined && {
        due_date: dto.due_date ? new Date(dto.due_date) : null,
      }),
      ...(dto.max_score !== undefined && { max_score: dto.max_score }),
    });
    await this.studentGradeRepository.syncByModuleId(
      updated.module_id ?? current.module_id,
    );
    if (dto.module_id && dto.module_id !== current.module_id) {
      await this.studentGradeRepository.syncByModuleId(current.module_id);
    }
    return updated;
  }

  async remove(id: string) {
    const existing = await this.findOne(id);
    await this.assignmentRepository.delete(id);
    await this.studentGradeRepository.syncByModuleId(existing.module_id);
    return { success: true, id };
  }

  private async validateType(id: string, typeId: string) {
    const module = await this.moduleRepository.findById(id);
    if (!module) {
      throw new NotFoundException("Learning module not found");
    }
    const assignmentType = await this.assignmentTypeRepository.findById(
      module.class_subject.class.institution_id,
      typeId,
    );
    if (!assignmentType) {
      throw new NotFoundException("Assignment type not found");
    }
  }
}
