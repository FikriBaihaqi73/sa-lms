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
  CreateModuleContentDto,
  UpdateModuleContentDto,
} from "@repo/shared/schemas/module-content.schema";
import type { Request } from "express";
import { ZodValidationPipe } from "nestjs-zod";
import { Roles } from "../auth/roles.decorator";
import { ModuleContentService } from "./module-content.service";

@ApiTags("Module Contents")
@ApiBearerAuth("JWT-auth")
@Roles("admin")
@Controller("module-contents")
export class ModuleContentController {
  constructor(private readonly moduleContentService: ModuleContentService) {}

  @Get()
  @ApiOperation({
    summary: "Get all module contents with pagination and search",
  })
  async findAll(
    @Req() request: Request & { user: { sub: string } },
    @Query("page") page: string = "1",
    @Query("limit") limit: string = "10",
    @Query("search") search?: string,
    @Query("moduleId") moduleId?: string,
    @Query("contentType") contentType?: string,
  ) {
    const pageNumber = parseInt(page, 10) || 1;
    const limitNumber = parseInt(limit, 10) || 10;

    const result = await this.moduleContentService.findAll(
      pageNumber,
      limitNumber,
      {
        search,
        moduleId: moduleId || undefined,
        contentType: contentType || undefined,
      },
      request.user.sub,
    );
    return ResponseHelper.success(
      result.data,
      "Module contents retrieved successfully",
      200,
      result.meta,
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Get module content by ID" })
  async findOne(
    @Param("id") id: string,
    @Req() request: Request & { user: { sub: string } },
  ) {
    return ResponseHelper.success(
      await this.moduleContentService.findOne(id, request.user.sub),
      "Module content detail retrieved successfully",
    );
  }

  @Post()
  @ApiOperation({ summary: "Create module content" })
  async create(
    @Body(new ZodValidationPipe()) dto: CreateModuleContentDto,
    @Req() request: Request & { user: { sub: string } },
  ) {
    return ResponseHelper.success(
      await this.moduleContentService.create(dto, request.user.sub),
      "Module content created successfully",
      201,
    );
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update module content" })
  async update(
    @Param("id") id: string,
    @Body(new ZodValidationPipe()) dto: UpdateModuleContentDto,
    @Req() request: Request & { user: { sub: string } },
  ) {
    return ResponseHelper.success(
      await this.moduleContentService.update(id, dto, request.user.sub),
      "Module content updated successfully",
    );
  }

  @Delete(":id")
  @ApiOperation({ summary: "Soft-delete module content" })
  async remove(
    @Param("id") id: string,
    @Req() request: Request & { user: { sub: string } },
  ) {
    return ResponseHelper.success(
      await this.moduleContentService.remove(id, request.user.sub),
      "Module content deleted successfully",
    );
  }
}
