import type { PrismaClient } from "#generated/client";
import { assignmentTypeSelect } from "#selects/assignment-type.select";

export interface CreateAssignmentTypeInput {
  name: string;
  description?: string | undefined;
}
export type UpdateAssignmentTypeInput = {
  name?: string | undefined;
  description?: string | undefined;
};

export class AssignmentTypeRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(institutionId: string, data: CreateAssignmentTypeInput) {
    const key = { institution_id: institutionId, name: data.name };
    const archived = await this.prisma.assignmentTypes.findFirst({
      where: { ...key, deleted_at: { not: null } },
      select: { id: true },
    });
    const description = data.description ?? null;
    if (archived) {
      return this.prisma.assignmentTypes.update({
        where: { id: archived.id, ...key, deleted_at: { not: null } },
        data: { description, deleted_at: null },
        select: assignmentTypeSelect,
      });
    }
    return this.prisma.assignmentTypes.create({
      data: { ...key, description },
      select: assignmentTypeSelect,
    });
  }

  findById(institutionId: string, id: string) {
    return this.prisma.assignmentTypes.findFirst({
      where: { id, institution_id: institutionId, deleted_at: null },
      select: assignmentTypeSelect,
    });
  }

  findByName(institutionId: string, name: string) {
    return this.prisma.assignmentTypes.findFirst({
      where: { institution_id: institutionId, name, deleted_at: null },
      select: assignmentTypeSelect,
    });
  }

  findAll(institutionId: string) {
    return this.prisma.assignmentTypes.findMany({
      where: { institution_id: institutionId, deleted_at: null },
      select: assignmentTypeSelect,
    });
  }

  update(institutionId: string, id: string, data: UpdateAssignmentTypeInput) {
    return this.prisma.assignmentTypes.update({
      where: { id, institution_id: institutionId, deleted_at: null },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
      },
      select: assignmentTypeSelect,
    });
  }

  delete(institutionId: string, id: string) {
    return this.prisma.assignmentTypes.updateMany({
      where: {
        id,
        institution_id: institutionId,
        deleted_at: null,
        assignments: { none: { deleted_at: null } },
      },
      data: { deleted_at: new Date() },
    });
  }
}
