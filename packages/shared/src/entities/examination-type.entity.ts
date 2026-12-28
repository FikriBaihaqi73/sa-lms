import type { Prisma } from "#generated/client";
import { examinationTypeSelect } from "#selects/examination-type.select";

// Tipe balikan untuk satu objek Examination Type
export type ExaminationTypeEntity = Prisma.ExaminationTypesGetPayload<{
  select: typeof examinationTypeSelect;
}>;

// Tipe balikan jika datanya berupa Array (untuk list)
export type ExaminationTypeListEntity = ExaminationTypeEntity[];
