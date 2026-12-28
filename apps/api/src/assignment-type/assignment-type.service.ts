import { Injectable } from "@nestjs/common";
import type { AssignmentTypeEntity } from "@repo/shared/entities/assignment-type.entity";
import { AssignmentTypeRepository } from "@repo/shared/infrastructure/repository/assignment-type.repository";

import { InstitutionTypeService } from "../common/institution-type.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AssignmentTypeService extends InstitutionTypeService<AssignmentTypeEntity> {
  private readonly repository: AssignmentTypeRepository;

  constructor(prisma: PrismaService) {
    const repository = new AssignmentTypeRepository(prisma.client);
    super(prisma, repository, "Assignment type");
    this.repository = repository;
  }

  async findAll(userId: string) {
    return this.repository.findAll(await this.institutionIdFor(userId));
  }
}
