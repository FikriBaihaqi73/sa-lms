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
  ClassAnnouncementSearchDto,
  CreateClassAnnouncementDto,
  UpdateClassAnnouncementDto,
} from "@repo/shared/schemas/class-announcement.schema";
import type { Request } from "express";
import { ZodValidationPipe } from "nestjs-zod";
import { Roles } from "../auth/roles.decorator.js";
import { ClassAnnouncementsService } from "./class-announcements.service.js";

@ApiTags("Class Announcements")
@ApiBearerAuth("JWT-auth")
@Roles("admin")
@Controller("class-announcements")
export class ClassAnnouncementsController {
  constructor(
    private readonly classAnnouncementsService: ClassAnnouncementsService,
  ) {}

  @Post()
  @ApiOperation({ summary: "Create a new class announcement" })
  async create(
    @Body(new ZodValidationPipe())
    createClassAnnouncementDto: CreateClassAnnouncementDto,
    @Req() request: Request & { user: { sub: string } },
  ) {
    const result = await this.classAnnouncementsService.create(
      createClassAnnouncementDto,
      request.user.sub,
    );
    return ResponseHelper.success(
      result,
      "Class Announcement created successfully",
      201,
    );
  }

  @Get()
  @ApiOperation({
    summary: "Get all class announcements with pagination and search",
  })
  async findAll(
    @Query(new ZodValidationPipe()) query: ClassAnnouncementSearchDto,
    @Req() request: Request & { user: { sub: string } },
  ) {
    const result = await this.classAnnouncementsService.findAll(
      query,
      request.user.sub,
    );
    return ResponseHelper.success(
      result.data,
      "Class Announcements fetched successfully",
      200,
      result.meta,
    );
  }

  @Get("stats")
  @ApiOperation({
    summary:
      "Get class announcement statistics for the authenticated institution",
  })
  async stats(@Req() request: Request & { user: { sub: string } }) {
    return ResponseHelper.success(
      await this.classAnnouncementsService.stats(request.user.sub),
      "Class announcement statistics retrieved successfully",
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Get class announcement by ID" })
  async findOne(
    @Param("id") id: string,
    @Req() request: Request & { user: { sub: string } },
  ) {
    const result = await this.classAnnouncementsService.findById(
      id,
      request.user.sub,
    );
    return ResponseHelper.success(
      result,
      "Class Announcement fetched successfully",
    );
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update class announcement by ID" })
  async update(
    @Param("id") id: string,
    @Body(new ZodValidationPipe())
    updateClassAnnouncementDto: UpdateClassAnnouncementDto,
    @Req() request: Request & { user: { sub: string } },
  ) {
    const result = await this.classAnnouncementsService.update(
      id,
      updateClassAnnouncementDto,
      request.user.sub,
    );
    return ResponseHelper.success(
      result,
      "Class Announcement updated successfully",
    );
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete class announcement by ID" })
  async remove(
    @Param("id") id: string,
    @Req() request: Request & { user: { sub: string } },
  ) {
    const result = await this.classAnnouncementsService.remove(
      id,
      request.user.sub,
    );
    return ResponseHelper.success(
      result,
      "Class Announcement deleted successfully",
    );
  }
}
