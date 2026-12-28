import { Module } from "@nestjs/common";
import { ExaminationTypeController } from "./examination-type.controller";
import { ExaminationTypeService } from "./examination-type.service";

@Module({
  controllers: [ExaminationTypeController],
  providers: [ExaminationTypeService],
  exports: [ExaminationTypeService],
})
export class ExaminationTypeModule {}
