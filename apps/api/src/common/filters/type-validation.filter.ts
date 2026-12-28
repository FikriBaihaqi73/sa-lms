import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
} from "@nestjs/common";
import type { Response } from "express";
import { ZodValidationException } from "nestjs-zod";
import { ZodError } from "zod";

@Catch(ZodValidationException)
export class TypeValidationFilter implements ExceptionFilter {
  catch(exception: ZodValidationException, host: ArgumentsHost) {
    const error = exception.getZodError();
    const errors =
      error instanceof ZodError
        ? error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          }))
        : [];
    host.switchToHttp().getResponse<Response>().status(400).json({
      status: "error",
      code: 400,
      message: "Validation failed",
      errors,
    });
  }
}
