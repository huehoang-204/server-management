import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';

import { AuditLogModule } from '../audit-log/audit-log.module';
import { UsersModule } from '../users/users.module';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PasswordHasherService } from './password-hasher.service';
import { RefreshTokenCookieService } from './refresh-token-cookie.service';
import { RefreshTokenRepository } from './refresh-token.repository';
import { SessionService } from './session.service';
import { TokenService } from './token.service';

@Module({
  // Secret/TTL truyền khi ký/kiểm (TokenService) để không có cấu hình mặc định ngầm.
  imports: [JwtModule.register({}), UsersModule, AuditLogModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionService,
    TokenService,
    PasswordHasherService,
    RefreshTokenRepository,
    RefreshTokenCookieService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
  exports: [TokenService, PasswordHasherService],
})
export class AuthModule {}
