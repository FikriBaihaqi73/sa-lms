import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ResponseHelper } from "@repo/shared/http/response";
import {
  CreateExaminationScoreDto,
  ExaminationScoreParticipantQueryDto,
  ExaminationScoreSummaryQueryDto,
  UpdateExaminationScoreDto,
} from "@repo/shared/schemas/examination-score.schema";
import type { Request } from "express";
import { ZodValidationPipe } from "nestjs-zod";
import { Roles } from "../auth/roles.decorator";
import { ExaminationScoreService } from "./examination-score.service";

type AuthenticatedRequest = Request & { user: { sub: string } };

@ApiTags("Examination Scores")
@ApiBearerAuth("JWT-auth")
@Roles("admin")
@Controller("examination-scores")
export class ExaminationScoreController {
  constructor(
    private readonly examinationScoreService: ExaminationScoreService,
  ) {}

  @Get("examinations")
  @ApiOperation({ summary: "Menampilkan ringkasan nilai seluruh ujian" })
  async findExaminationSummaries(
    @Req() request: AuthenticatedRequest,
    @Query(new ZodValidationPipe()) query: ExaminationScoreSummaryQueryDto,
  ) {
    return ResponseHelper.success(
      await this.examinationScoreService.findExaminationSummaries(
        query,
        request.user,
      ),
      "Ringkasan ujian berhasil dimuat.",
    );
  }

  @Get("examinations/:examinationId/participants")
  @ApiOperation({ summary: "Menampilkan peserta dan nilai pada satu ujian" })
  async findExaminationParticipants(
    @Req() request: AuthenticatedRequest,
    @Param("examinationId") examinationId: string,
    @Query(new ZodValidationPipe()) query: ExaminationScoreParticipantQueryDto,
  ) {
    return ResponseHelper.success(
      await this.examinationScoreService.findExaminationParticipants(
        examinationId,
        query,
        request.user,
      ),
      "Peserta ujian berhasil dimuat.",
    );
  }

  @Get()
  @ApiOperation({ summary: "Menampilkan seluruh nilai ujian" })
  async findAll(
    @Req() request: AuthenticatedRequest,
    @Query("page") page = "1",
    @Query("limit") limit = "10",
    @Query("search") search?: string,
  ) {
    return ResponseHelper.success(
      await this.examinationScoreService.findAll(
        Number(page) || 1,
        Number(limit) || 10,
        search,
        request.user,
      ),
      "Nilai ujian berhasil dimuat.",
    );
  }

  @Get("examination/:examinationId")
  @ApiOperation({ summary: "Menampilkan nilai berdasarkan ujian" })
  async findByExamination(
    @Req() request: AuthenticatedRequest,
    @Param("examinationId") examinationId: string,
  ) {
    return ResponseHelper.success(
      await this.examinationScoreService.findByExamination(
        examinationId,
        request.user,
      ),
      "Nilai ujian berhasil dimuat.",
    );
  }

  @Get("student/:studentId")
  @ApiOperation({ summary: "Menampilkan nilai berdasarkan siswa" })
  async findByStudent(
    @Req() request: AuthenticatedRequest,
    @Param("studentId") studentId: string,
  ) {
    return ResponseHelper.success(
      await this.examinationScoreService.findByStudent(studentId, request.user),
      "Nilai siswa berhasil dimuat.",
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Menampilkan detail nilai ujian" })
  async findOne(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return ResponseHelper.success(
      await this.examinationScoreService.findOne(id, request.user),
      "Detail nilai berhasil dimuat.",
    );
  }

  @Post()
  @ApiOperation({ summary: "Menyimpan nilai ujian" })
  async create(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe()) dto: CreateExaminationScoreDto,
  ) {
    return ResponseHelper.success(
      await this.examinationScoreService.create(dto, request.user),
      "Nilai ujian berhasil disimpan.",
      201,
    );
  }

  @Patch(":id")
  @ApiOperation({ summary: "Memperbarui nilai ujian" })
  async update(
    @Req() request: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe()) dto: UpdateExaminationScoreDto,
  ) {
    return ResponseHelper.success(
      await this.examinationScoreService.update(id, dto, request.user),
      "Nilai ujian berhasil diperbarui.",
    );
  }

  @Delete(":id")
  @ApiOperation({ summary: "Menghapus nilai ujian secara soft delete" })
  async remove(@Req() request: AuthenticatedRequest, @Param("id") id: string) {
    return ResponseHelper.success(
      await this.examinationScoreService.remove(id, request.user),
      "Nilai ujian berhasil dihapus.",
    );
  }
}
