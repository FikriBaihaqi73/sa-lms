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
  CreateExaminationTypeDto,
  ExaminationTypeQueryDto,
  UpdateExaminationTypeDto,
} from "@repo/shared/schemas/examination-type.schema";
import type { Request } from "express";
import { ZodValidationPipe } from "nestjs-zod";
import { Roles } from "../auth/roles.decorator";
import { TypeValidationFilter } from "../common/filters/type-validation.filter";
import { ExaminationTypeService } from "./examination-type.service";

type AuthenticatedRequest = Request & { user: { sub: string } };

@ApiTags("Examination Types")
@ApiBearerAuth("JWT-auth")
// Examination types are managed by institution owners (Admin). Superadmin
// platform accounts and other roles are excluded by the global RolesGuard.
@UseFilters(TypeValidationFilter)
@Roles("admin")
@Controller("examination-types")
export class ExaminationTypeController {
  constructor(
    private readonly examinationTypeService: ExaminationTypeService,
  ) {}

  @Get()
  @ApiOperation({
    summary: "Search and paginate examination types in the current institution",
  })
  async findAll(
    @Req() req: AuthenticatedRequest,
    @Query(new ZodValidationPipe()) query: ExaminationTypeQueryDto,
  ) {
    const result = await this.examinationTypeService.findAll(
      req.user.sub,
      query,
    );
    return ResponseHelper.success(
      result.data,
      "Examination types retrieved successfully",
      200,
      result.meta,
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Get an examination type by ID" })
  async findOne(
    @Req() req: AuthenticatedRequest,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return ResponseHelper.success(
      await this.examinationTypeService.findOne(id, req.user.sub),
      "Examination type detail retrieved successfully",
    );
  }

  @Post()
  @ApiOperation({ summary: "Create an examination type" })
  async create(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe()) dto: CreateExaminationTypeDto,
  ) {
    return ResponseHelper.success(
      await this.examinationTypeService.create(dto, req.user.sub),
      "Examination type created successfully",
      201,
    );
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update an examination type" })
  async update(
    @Req() req: AuthenticatedRequest,
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe()) dto: UpdateExaminationTypeDto,
  ) {
    return ResponseHelper.success(
      await this.examinationTypeService.update(id, dto, req.user.sub),
      "Examination type updated successfully",
    );
  }

  @Delete(":id")
  @ApiOperation({ summary: "Soft-delete an examination type" })
  async remove(
    @Req() req: AuthenticatedRequest,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return ResponseHelper.success(
      await this.examinationTypeService.remove(id, req.user.sub),
      "Examination type deleted successfully",
    );
  }
}
