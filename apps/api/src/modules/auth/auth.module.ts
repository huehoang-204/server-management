import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { AuditLogModule } from '../audit-log/audit-log.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { UsersRepositoryModule } from '../users/users-repository.module';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PasswordHasherService } from './password-hasher.service';
import { PasswordResetTokenRepository } from './password-reset-token.repository';
import { PasswordResetService } from './password-reset.service';
import { RefreshTokenCookieService } from './refresh-token-cookie.service';
import { RefreshTokenRepository } from './refresh-token.repository';
import { SessionService } from './session.service';
import { TokenService } from './token.service';

/** JwtAuthGuard được đăng ký global trong AppModule để cố định thứ tự chạy các guard. */
@Module({
  // Secret/TTL truyền khi ký/kiểm (TokenService) để không có cấu hình mặc định ngầm.
  imports: [JwtModule.register({}), UsersRepositoryModule, AuditLogModule, PermissionsModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionService,
    TokenService,
    PasswordHasherService,
    PasswordResetService,
    PasswordResetTokenRepository,
    RefreshTokenRepository,
    RefreshTokenCookieService,
    JwtAuthGuard,
  ],
  exports: [
    JwtAuthGuard,
    PasswordHasherService,
    PasswordResetService,
    SessionService,
    TokenService,
  ],
})
export class AuthModule {}
