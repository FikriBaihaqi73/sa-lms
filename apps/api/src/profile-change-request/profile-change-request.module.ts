import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { ProfileChangeRequestController } from "./profile-change-request.controller";
import { ProfileChangeRequestService } from "./profile-change-request.service";

@Module({
  imports: [PrismaModule],
  controllers: [ProfileChangeRequestController],
  providers: [ProfileChangeRequestService],
  exports: [ProfileChangeRequestService],
})
export class ProfileChangeRequestModule {}
