import type { ArgumentsHost } from "@nestjs/common";
import { ExaminationTypeQuerySchema } from "@repo/shared/schemas/examination-type.schema";
import { ZodValidationException } from "nestjs-zod";
import { TypeValidationFilter } from "./type-validation.filter";

it("reports every invalid query field and its Zod message", () => {
  const parsed = ExaminationTypeQuerySchema.safeParse({ page: 0, limit: 101 });
  if (parsed.success) throw new Error("Expected invalid pagination");
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  new TypeValidationFilter().catch(
    new ZodValidationException(parsed.error),
    host,
  );
  expect(status).toHaveBeenCalledWith(400);
  expect(json).toHaveBeenCalledWith({
    status: "error",
    code: 400,
    message: "Validation failed",
    errors: [
      { field: "page", message: expect.any(String) },
      { field: "limit", message: expect.any(String) },
    ],
  });
});
