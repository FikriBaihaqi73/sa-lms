import { createZodDto } from "nestjs-zod/dto";
import {
  LoginSchema,
  LogoutSchema,
  RefreshTokenSchema,
  RegisterSchema,
} from "./auth-validation.schema.js";

export {
  LoginSchema,
  LogoutSchema,
  RefreshTokenSchema,
  RegisterSchema,
} from "./auth-validation.schema.js";

export class RegisterDto extends createZodDto(RegisterSchema) {}
export class LoginDto extends createZodDto(LoginSchema) {}
export class logoutDto extends createZodDto(LogoutSchema) {}
export class RefreshTokenDto extends createZodDto(RefreshTokenSchema) {}
