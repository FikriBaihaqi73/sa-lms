import { Injectable } from "@nestjs/common";
import type { ExaminationTypeEntity } from "@repo/shared/entities/examination-type.entity";
import { ExaminationTypeRepository } from "@repo/shared/infrastructure/repository/examination-type.repository";
import type { ExaminationTypeQueryDto } from "@repo/shared/schemas/examination-type.schema";
import { InstitutionTypeService } from "../common/institution-type.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ExaminationTypeService extends InstitutionTypeService<ExaminationTypeEntity> {
  private readonly repository: ExaminationTypeRepository;

  constructor(prisma: PrismaService) {
    const repository = new ExaminationTypeRepository(prisma.client);
    super(prisma, repository, "Examination type");
    this.repository = repository;
  }

  async findAll(userId: string, query: ExaminationTypeQueryDto) {
    return this.repository.findAll(
      await this.institutionIdFor(userId),
      query.page,
      query.limit,
      query.search,
    );
  }
}
