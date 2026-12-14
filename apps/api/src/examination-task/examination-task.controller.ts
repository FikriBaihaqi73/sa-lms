import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseFilters,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ResponseHelper } from "@repo/shared/http/response";
import {
  AutoGradeExaminationTaskDto,
  CreateExaminationTaskDto,
  ExaminationTaskQueryDto,
  ToggleExaminationTaskPublishDto,
  UpdateExaminationTaskDto,
} from "@repo/shared/schemas/examination-task.schema";
import type { Request } from "express";
import { ZodValidationPipe } from "nestjs-zod";
import { Roles } from "../auth/roles.decorator";
import { TypeValidationFilter } from "../common/filters/type-validation.filter";
import { ExaminationTaskService } from "./examination-task.service";

type AuthenticatedRequest = Request & { user: { sub: string } };

@ApiTags("Examination Tasks")
@ApiBearerAuth("JWT-auth")
@UseFilters(TypeValidationFilter)
@Roles("admin")
@Controller("examinations/:examinationId/tasks")
export class ExaminationTaskController {
  constructor(private readonly service: ExaminationTaskService) {}

  @Get()
  @ApiOperation({
    summary: "Menampilkan daftar tugas ujian beserta statistik dan pagination",
  })
  async findAll(
    @Req() request: AuthenticatedRequest,
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Query(new ZodValidationPipe()) query: ExaminationTaskQueryDto,
  ) {
    const filters = {
      page: query.page,
      limit: query.limit,
      ...(query.search !== undefined && { search: query.search }),
      ...(query.isPublished !== undefined && {
        isPublished: query.isPublished,
      }),
      ...(query.examinationTypeId !== undefined && {
        examinationTypeId: query.examinationTypeId,
      }),
    };
    return ResponseHelper.success(
      await this.service.findAll(examinationId, filters, request.user),
      "Daftar tugas ujian berhasil dimuat.",
    );
  }

  @Get(":taskId")
  @ApiOperation({ summary: "Menampilkan detail tugas ujian" })
  async findById(
    @Req() request: AuthenticatedRequest,
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("taskId", ParseUUIDPipe) taskId: string,
  ) {
    return ResponseHelper.success(
      await this.service.findById(examinationId, taskId, request.user),
      "Detail tugas ujian berhasil dimuat.",
    );
  }

  @Post()
  @ApiOperation({ summary: "Menambahkan tugas ujian baru" })
  async create(
    @Req() request: AuthenticatedRequest,
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Body(new ZodValidationPipe()) data: CreateExaminationTaskDto,
  ) {
    return ResponseHelper.success(
      await this.service.create(examinationId, data, request.user),
      "Tugas ujian berhasil ditambahkan.",
      201,
    );
  }

  @Patch(":taskId")
  @ApiOperation({ summary: "Memperbarui tugas ujian" })
  async update(
    @Req() request: AuthenticatedRequest,
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @Body(new ZodValidationPipe()) data: UpdateExaminationTaskDto,
  ) {
    return ResponseHelper.success(
      await this.service.update(examinationId, taskId, data, request.user),
      "Tugas ujian berhasil diperbarui.",
    );
  }

  @Patch(":taskId/publish")
  @ApiOperation({
    summary: "Mengubah status publikasi tugas ujian (Draft / Publik)",
  })
  async togglePublish(
    @Req() request: AuthenticatedRequest,
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @Body(new ZodValidationPipe()) data: ToggleExaminationTaskPublishDto,
  ) {
    return ResponseHelper.success(
      await this.service.togglePublish(
        examinationId,
        taskId,
        data.isPublished,
        request.user,
      ),
      data.isPublished
        ? "Tugas ujian berhasil dipublikasikan."
        : "Tugas ujian berhasil dikembalikan ke Draft.",
    );
  }

  @Post(":taskId/auto-grade")
  @ApiOperation({
    summary:
      "Menghitung nilai otomatis tugas ujian berdasarkan kunci jawaban dan poin setiap soal",
  })
  async autoGrade(
    @Req() request: AuthenticatedRequest,
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @Body(new ZodValidationPipe()) data: AutoGradeExaminationTaskDto,
  ) {
    return ResponseHelper.success(
      await this.service.autoGrade(examinationId, taskId, data, request.user),
      "Penilaian otomatis tugas ujian berhasil dihitung.",
    );
  }

  @Delete(":taskId")
  @ApiOperation({ summary: "Menghapus tugas ujian secara soft delete" })
  async delete(
    @Req() request: AuthenticatedRequest,
    @Param("examinationId", ParseUUIDPipe) examinationId: string,
    @Param("taskId", ParseUUIDPipe) taskId: string,
  ) {
    return ResponseHelper.success(
      await this.service.softDelete(examinationId, taskId, request.user),
      "Tugas ujian berhasil dihapus.",
    );
  }
}
