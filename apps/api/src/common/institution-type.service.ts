import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import type { PrismaService } from "../prisma/prisma.service";

interface TypeInput {
  name: string;
  description?: string | undefined;
}

type TypePatch = { [K in keyof TypeInput]?: TypeInput[K] | undefined };

interface InstitutionTypeRepository<T> {
  findById(institutionId: string, id: string): Promise<T | null>;
  findByName(institutionId: string, name: string): Promise<T | null>;
  create(institutionId: string, dto: TypeInput): Promise<T>;
  update(institutionId: string, id: string, dto: TypePatch): Promise<T>;
  delete(institutionId: string, id: string): Promise<{ count: number }>;
}

export abstract class InstitutionTypeService<T extends { id: string }> {
  protected constructor(
    private readonly prisma: PrismaService,
    private readonly types: InstitutionTypeRepository<T>,
    private readonly label: string,
  ) {}

  protected async institutionIdFor(userId: string) {
    const profile = await this.prisma.client.profile.findFirst({
      where: { userId, deletedAt: null },
      select: { institutionId: true },
    });
    if (!profile?.institutionId)
      throw new ForbiddenException("Institution access is required");
    return profile.institutionId;
  }

  private async requireType(institutionId: string, id: string) {
    const type = await this.types.findById(institutionId, id);
    if (!type) throw new NotFoundException(this.label + " not found");
    return type;
  }

  async findOne(id: string, userId: string) {
    return this.requireType(await this.institutionIdFor(userId), id);
  }

  async create(dto: TypeInput, userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    return this.save(institutionId, dto.name, () =>
      this.types.create(institutionId, dto),
    );
  }

  async update(id: string, dto: TypePatch, userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    await this.requireType(institutionId, id);
    return this.save(
      institutionId,
      dto.name,
      () => this.types.update(institutionId, id, dto),
      id,
    );
  }

  private async save(
    institutionId: string,
    name: string | undefined,
    write: () => Promise<T>,
    id?: string,
  ) {
    const duplicate = this.label + " name already exists";
    if (name !== undefined) {
      const existing = await this.types.findByName(institutionId, name);
      if (existing && existing.id !== id)
        throw new ConflictException(duplicate);
    }
    try {
      return await write();
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error) {
        if (error.code === "P2002" || (!id && error.code === "P2025"))
          throw new ConflictException(duplicate);
        if (error.code === "P2025")
          throw new NotFoundException(this.label + " not found");
      }
      throw error;
    }
  }

  async remove(id: string, userId: string) {
    const institutionId = await this.institutionIdFor(userId);
    const result = await this.types.delete(institutionId, id);
    if (!result.count) {
      await this.requireType(institutionId, id);
      throw new ConflictException(this.label + " is still in use");
    }
    return { success: true, id };
  }
}
