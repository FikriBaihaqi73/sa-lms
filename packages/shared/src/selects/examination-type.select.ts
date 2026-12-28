import type { Prisma } from "#generated/client";

export const examinationTypeSelect = {
  id: true,
  name: true,
  description: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.ExaminationTypesSelect;

export type ExaminationTypeSelectType = typeof examinationTypeSelect;

export type ExaminationTypeEntity = Prisma.ExaminationTypesGetPayload<{
  select: ExaminationTypeSelectType;
}>;
