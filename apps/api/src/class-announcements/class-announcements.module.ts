import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ClassAnnouncementsController } from "./class-announcements.controller.js";
import { ClassAnnouncementsService } from "./class-announcements.service.js";

@Module({
  controllers: [ClassAnnouncementsController],
  imports: [AuthModule],
  providers: [ClassAnnouncementsService],
  exports: [ClassAnnouncementsService],
})
export class ClassAnnouncementsModule {}
