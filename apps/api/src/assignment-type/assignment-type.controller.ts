import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseFilters,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ResponseHelper } from "@repo/shared/http/response";
import {
  CreateAssignmentTypeDto,
  UpdateAssignmentTypeDto,
} from "@repo/shared/schemas/assignment-type.schema";
import type { Request } from "express";
import { ZodValidationPipe } from "nestjs-zod";
import { Roles } from "../auth/roles.decorator";
import { TypeValidationFilter } from "../common/filters/type-validation.filter";
import { AssignmentTypeService } from "./assignment-type.service";

type AuthenticatedRequest = Request & { user: { sub: string } };

@ApiTags("Assignment Types")
@ApiBearerAuth("JWT-auth")
// Assignment types are managed by institution owners (Admin). Superadmin
// platform accounts and other roles are excluded by the global RolesGuard.
@UseFilters(TypeValidationFilter)
@Roles("admin")
@Controller("assignment-types")
export class AssignmentTypeController {
  constructor(private readonly assignmentTypeService: AssignmentTypeService) {}

  @Get()
  @ApiOperation({ summary: "Get all assignment types" })
  async findAll(@Req() req: AuthenticatedRequest) {
    return ResponseHelper.success(
      await this.assignmentTypeService.findAll(req.user.sub),
      "Assignment types retrieved successfully",
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Get an assignment type by ID" })
  async findOne(
    @Req() req: AuthenticatedRequest,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return ResponseHelper.success(
      await this.assignmentTypeService.findOne(id, req.user.sub),
      "Assignment type detail retrieved successfully",
    );
  }

  @Post()
  @ApiOperation({ summary: "Create an assignment type" })
  async create(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe()) dto: CreateAssignmentTypeDto,
  ) {
    return ResponseHelper.success(
      await this.assignmentTypeService.create(dto, req.user.sub),
      "Assignment type created successfully",
      201,
    );
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update an assignment type" })
  async update(
    @Req() req: AuthenticatedRequest,
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe()) dto: UpdateAssignmentTypeDto,
  ) {
    return ResponseHelper.success(
      await this.assignmentTypeService.update(id, dto, req.user.sub),
      "Assignment type updated successfully",
    );
  }

  @Delete(":id")
  @ApiOperation({ summary: "Soft-delete an assignment type" })
  async remove(
    @Req() req: AuthenticatedRequest,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return ResponseHelper.success(
      await this.assignmentTypeService.remove(id, req.user.sub),
      "Assignment type deleted successfully",
    );
  }
}
