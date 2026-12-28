import { createZodDto } from "nestjs-zod/dto";
import { z } from "zod";

export const CreateExaminationTypeSchema = z.object({
  name: z.string().trim().min(1).describe("Examination type name"),
  description: z.string().optional().describe("Examination type description"),
});

export const UpdateExaminationTypeSchema =
  CreateExaminationTypeSchema.partial();

export class CreateExaminationTypeDto extends createZodDto(
  CreateExaminationTypeSchema,
) {}
export class UpdateExaminationTypeDto extends createZodDto(
  UpdateExaminationTypeSchema,
) {}

export const ExaminationTypeQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).describe("Page number"),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10)
    .describe("Items per page"),
  search: z
    .string()
    .trim()
    .optional()
    .describe("Search by name or description"),
});
export class ExaminationTypeQueryDto extends createZodDto(
  ExaminationTypeQuerySchema,
) {}
