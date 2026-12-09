import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { GradeRepository } from "@repo/shared/infrastructure/repository/grades.repository";
import type {
  CreateGradeDto,
  UpdateGradeDto,
} from "@repo/shared/schemas/grade.schema";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class GradeService {
  private readonly gradesRepository: GradeRepository;

  constructor(private readonly prisma: PrismaService) {
    this.gradesRepository = new GradeRepository(this.prisma.client);
  }

  async findAll() {
    return this.gradesRepository.findAll();
  }

  async findOne(id: string) {
    const grade = await this.gradesRepository.findById(id);
    if (!grade) {
      throw new NotFoundException("Grade not found");
    }
    return grade;
  }

  async create(dto: CreateGradeDto) {
    const existing = await this.gradesRepository.findByGrade(dto.grade);
    if (existing) {
      throw new ConflictException("Grade already exists");
    }

    await this.ensureNoOverlappingRange(
      dto.minimumScore,
      dto.maximumScore,
    );

    const deleted = await this.gradesRepository.findDeletedByGrade(dto.grade);
    if (deleted) {
      return this.gradesRepository.restore(deleted.id, {
        grade: dto.grade,
        ...(dto.minimumScore !== undefined
          ? { minimumScore: dto.minimumScore }
          : {}),
        ...(dto.maximumScore !== undefined
          ? { maximumScore: dto.maximumScore }
          : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
      });
    }

    return this.gradesRepository.create({
      grade: dto.grade,
      ...(dto.minimumScore !== undefined
        ? { minimumScore: dto.minimumScore }
        : {}),
      ...(dto.maximumScore !== undefined
        ? { maximumScore: dto.maximumScore }
        : {}),
      ...(dto.description !== undefined
        ? { description: dto.description }
        : {}),
    });
  }

  async update(id: string, dto: UpdateGradeDto) {
    const current = await this.findOne(id);

    if (dto.grade !== undefined) {
      const existing = await this.gradesRepository.findByGrade(dto.grade);
      if (existing && existing.id !== id) {
        throw new ConflictException("Grade is already in use by another grade");
      }
    }

    const minimumScore =
      dto.minimumScore ??
      (current.minimumScore == null ? undefined : Number(current.minimumScore));
    const maximumScore =
      dto.maximumScore ??
      (current.maximumScore == null ? undefined : Number(current.maximumScore));
    const scoreChanged =
      dto.minimumScore !== undefined || dto.maximumScore !== undefined;

    if (scoreChanged) {
      await this.ensureNoOverlappingRange(
        minimumScore,
        maximumScore,
        id,
      );
    }

    return this.gradesRepository.update(id, {
      ...(dto.grade !== undefined ? { grade: dto.grade } : {}),
      ...(dto.minimumScore !== undefined
        ? { minimumScore: dto.minimumScore }
        : {}),
      ...(dto.maximumScore !== undefined
        ? { maximumScore: dto.maximumScore }
        : {}),
      ...(dto.description !== undefined
        ? { description: dto.description }
        : {}),
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.gradesRepository.delete(id);
    return { success: true, id };
  }

  private async ensureNoOverlappingRange(
    minimumScore: number | undefined,
    maximumScore: number | undefined,
    excludeId?: string,
  ) {
    if (minimumScore === undefined || maximumScore === undefined) return;

    const overlapping = await this.gradesRepository.findOverlapping(
      minimumScore,
      maximumScore,
      excludeId,
    );
    if (overlapping) {
      throw new ConflictException(
        `Rentang nilai ${minimumScore}–${maximumScore} bertabrakan dengan predikat ${overlapping.grade} (${overlapping.minimumScore}–${overlapping.maximumScore}). Rentang antar predikat tidak boleh saling tumpang tindih.`,
      );
    }
  }
}
