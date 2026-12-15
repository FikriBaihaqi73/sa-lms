import { Module } from "@nestjs/common";
import { ExaminationTaskRepository } from "@repo/shared/infrastructure/repository/examination-task.repository";
import { ExaminationTaskSubmissionRepository } from "@repo/shared/infrastructure/repository/examination-task-submission.repository";
import { PrismaModule } from "../prisma/prisma.module";
import { PrismaService } from "../prisma/prisma.service";
import { ExaminationTaskController } from "./examination-task.controller";
import { ExaminationTaskService } from "./examination-task.service";

@Module({
  imports: [PrismaModule],
  controllers: [ExaminationTaskController],
  providers: [
    ExaminationTaskService,
    {
      provide: ExaminationTaskRepository,
      useFactory: (prisma: PrismaService) =>
        new ExaminationTaskRepository(prisma.client),
      inject: [PrismaService],
    },
    {
      provide: ExaminationTaskSubmissionRepository,
      useFactory: (prisma: PrismaService) =>
        new ExaminationTaskSubmissionRepository(prisma.client),
      inject: [PrismaService],
    },
  ],
  exports: [ExaminationTaskService],
})
export class ExaminationTaskModule {}
