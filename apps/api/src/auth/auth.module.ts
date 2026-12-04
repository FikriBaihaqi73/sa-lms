import { Module } from "@nestjs/common";
import { JwtModule, type JwtSignOptions } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";

const jwtSecret = process.env.JWT_SECRET?.trim() || "jwt-secret-not-configured";
const accessTokenExpiresIn = (process.env.JWT_EXPIRES_IN ??
  "1h") as NonNullable<JwtSignOptions["expiresIn"]>;

@Module({
  imports: [
    JwtModule.register({
      secret: jwtSecret,
      signOptions: {
        expiresIn: accessTokenExpiresIn,
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard],
  exports: [AuthService, JwtModule, JwtAuthGuard],
})
export class AuthModule {}
