import { Injectable, NotFoundException } from "@nestjs/common";
import { AssignmentSubmissionRepository } from "@repo/shared/infrastructure/repository/assignment-submission.repository";
import { StudentGradeRepository } from "@repo/shared/infrastructure/repository/student-grade.repository";
import {
  CreateAssignmentSubmissionDto,
  UpdateAssignmentSubmissionDto,
} from "@repo/shared/schemas/assignment-submission.schema";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AssignmentSubmissionService {
  private readonly repository: AssignmentSubmissionRepository;
  private readonly studentGradeRepository: StudentGradeRepository;

  constructor(private readonly prisma: PrismaService) {
    this.repository = new AssignmentSubmissionRepository(this.prisma.client);
    this.studentGradeRepository = new StudentGradeRepository(
      this.prisma.client,
    );
  }

  async findAll(params?: { page?: number; limit?: number; search?: string }) {
    return this.repository.findAll(params);
  }

  async findById(id: string) {
    const submission = await this.repository.findById(id);
    if (!submission) {
      throw new NotFoundException("Assignment submission not found");
    }
    return submission;
  }

  async create(data: CreateAssignmentSubmissionDto) {
    const created = await this.repository.create(data as never);
    await this.studentGradeRepository.syncByAssignmentId(
      created.assignmentId,
      created.studentId,
    );
    return created;
  }

  async update(id: string, data: UpdateAssignmentSubmissionDto) {
    const existing = await this.findById(id);
    const updated = await this.repository.update(id, data as never);
    await this.studentGradeRepository.syncByAssignmentId(
      updated.assignmentId ?? existing.assignmentId,
      updated.studentId ?? existing.studentId,
    );
    return updated;
  }

  async delete(id: string) {
    const existing = await this.findById(id);
    const deleted = await this.repository.delete(id);
    await this.studentGradeRepository.syncByAssignmentId(
      existing.assignmentId,
      existing.studentId,
    );
    return deleted;
  }
}
