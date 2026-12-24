import {
  Body,
  Controller,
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
  ApproveProfileChangeRequestDto,
  CreateProfileChangeRequestDto,
  ProfileChangeRequestQueryDto,
  RejectProfileChangeRequestDto,
} from "@repo/shared/schemas/profile-change-request.schema";
import type { Request } from "express";
import { ZodValidationPipe } from "nestjs-zod";
import { Roles } from "../auth/roles.decorator";
import { ProfileChangeRequestService } from "./profile-change-request.service";

type AuthenticatedRequest = Request & { user: { sub: string } };

@ApiTags("Profile Change Requests")
@ApiBearerAuth("JWT-auth")
@Controller("profile-change-requests")
export class ProfileChangeRequestController {
  constructor(private readonly service: ProfileChangeRequestService) {}

  @Get("me")
  @Roles()
  @ApiOperation({
    summary:
      "Mengambil aturan field-level permission, profil siswa aktif, dan riwayat pengajuan pengguna saat ini",
  })
  async getMyOverview(@Req() req: AuthenticatedRequest) {
    return ResponseHelper.success(
      await this.service.getMyOverview(req.user.sub),
      "Data pengajuan perubahan profil berhasil dimuat.",
    );
  }

  @Post()
  @Roles()
  @ApiOperation({
    summary:
      "Mengajukan perubahan field profil siswa (otomatis jika diizinkan atau Pending Approval admin)",
  })
  async createMyRequest(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe()) dto: CreateProfileChangeRequestDto,
  ) {
    const result = await this.service.createMyRequest(req.user.sub, dto, {
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    });
    return ResponseHelper.success(
      result,
      result.status === "pending"
        ? "Pengajuan perubahan berhasil dikirim dan menunggu persetujuan admin."
        : "Perubahan profil berhasil diterapkan.",
      201,
    );
  }

  @Get()
  @Roles("admin", "superadmin")
  @ApiOperation({
    summary:
      "Menampilkan daftar pengajuan perubahan profil dalam lingkup institusi admin",
  })
  async findAll(
    @Req() req: AuthenticatedRequest,
    @Query(new ZodValidationPipe()) query: ProfileChangeRequestQueryDto,
  ) {
    const result = await this.service.findAllForAdmin(req.user.sub, query);
    return ResponseHelper.success(
      result.data,
      "Daftar pengajuan perubahan profil berhasil dimuat.",
      200,
      result.meta,
    );
  }

  @Patch(":id/approve")
  @Roles("admin", "superadmin")
  @ApiOperation({
    summary:
      "Menyetujui pengajuan perubahan profil dan menerapkan data secara atomic",
  })
  async approve(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe()) dto: ApproveProfileChangeRequestDto,
  ) {
    return ResponseHelper.success(
      await this.service.approve(id, req.user.sub, dto, {
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      }),
      "Pengajuan perubahan profil berhasil disetujui.",
    );
  }

  @Patch(":id/reject")
  @Roles("admin", "superadmin")
  @ApiOperation({
    summary: "Menolak pengajuan perubahan profil dengan alasan penolakan wajib",
  })
  async reject(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe()) dto: RejectProfileChangeRequestDto,
  ) {
    return ResponseHelper.success(
      await this.service.reject(id, req.user.sub, dto, {
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      }),
      "Pengajuan perubahan profil berhasil ditolak.",
    );
  }
}
