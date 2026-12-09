import { createZodDto } from "nestjs-zod/dto";
import { z } from "zod";

const gradeFields = {
  grade: z.string().min(1).describe("Grade name"),
  minimumScore: z.coerce.number().optional().describe("Minimum score"),
  maximumScore: z.coerce.number().optional().describe("Maximum score"),
  description: z.string().optional().describe("Grade description"),
};

const scoreRangeRefinement = {
  message: "Skor minimum tidak boleh lebih besar dari skor maksimum.",
  path: ["minimumScore"],
};

export const CreateGradeSchema = z
  .object(gradeFields)
  .refine(
    (data) =>
      data.minimumScore === undefined ||
      data.maximumScore === undefined ||
      data.minimumScore <= data.maximumScore,
    scoreRangeRefinement,
  );

export const UpdateGradeSchema = z
  .object(gradeFields)
  .partial()
  .refine(
    (data) =>
      data.minimumScore === undefined ||
      data.maximumScore === undefined ||
      data.minimumScore <= data.maximumScore,
    scoreRangeRefinement,
  );

export class CreateGradeDto extends createZodDto(CreateGradeSchema) {}
export class UpdateGradeDto extends createZodDto(UpdateGradeSchema) {}
