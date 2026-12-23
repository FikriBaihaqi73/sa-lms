import type { Prisma, PrismaClient } from "#generated/client";
import { examinationTypeSelect } from "#selects/examination-type.select";

export interface CreateExaminationTypeInput {
  name: string;
  description?: string | undefined;
}
export type UpdateExaminationTypeInput = {
  name?: string | undefined;
  description?: string | undefined;
};

export class ExaminationTypeRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(institutionId: string, data: CreateExaminationTypeInput) {
    const key = { institution_id: institutionId, name: data.name };
    const archived = await this.prisma.examinationTypes.findFirst({
      where: { ...key, deleted_at: { not: null } },
      select: { id: true },
    });
    const description = data.description ?? null;
    if (archived) {
      return this.prisma.examinationTypes.update({
        where: { id: archived.id, ...key, deleted_at: { not: null } },
        data: { description, deleted_at: null },
        select: examinationTypeSelect,
      });
    }
    return this.prisma.examinationTypes.create({
      data: { ...key, description },
      select: examinationTypeSelect,
    });
  }

  findById(institutionId: string, id: string) {
    return this.prisma.examinationTypes.findFirst({
      where: { id, institution_id: institutionId, deleted_at: null },
      select: examinationTypeSelect,
    });
  }

  findByName(institutionId: string, name: string) {
    return this.prisma.examinationTypes.findFirst({
      where: { institution_id: institutionId, name, deleted_at: null },
      select: examinationTypeSelect,
    });
  }

  async findAll(
    institutionId: string,
    page: number,
    limit: number,
    search?: string,
  ) {
    const where: Prisma.ExaminationTypesWhereInput = {
      institution_id: institutionId,
      deleted_at: null,
      ...(search && {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      }),
    };
    const [data, totalData] = await Promise.all([
      this.prisma.examinationTypes.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: "asc" },
        select: examinationTypeSelect,
      }),
      this.prisma.examinationTypes.count({ where }),
    ]);
    return {
      data,
      meta: {
        totalData,
        totalPages: Math.ceil(totalData / limit),
        currentPage: page,
        perPage: limit,
      },
    };
  }

  update(institutionId: string, id: string, data: UpdateExaminationTypeInput) {
    return this.prisma.examinationTypes.update({
      where: { id, institution_id: institutionId, deleted_at: null },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
      },
      select: examinationTypeSelect,
    });
  }

  delete(institutionId: string, id: string) {
    return this.prisma.examinationTypes.updateMany({
      where: {
        id,
        institution_id: institutionId,
        deleted_at: null,
        examinations: { none: { deletedAt: null } },
        examinationTasks: { none: { deletedAt: null } },
      },
      data: { deleted_at: new Date() },
    });
  }
}
