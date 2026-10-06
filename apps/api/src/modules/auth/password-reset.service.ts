import { Inject, Injectable } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { ErrorCode, type PasswordSetupLink } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';
import { type RequestMeta } from '../../common/types/request-meta.type';
import { appConfig } from '../../config/app.config';
import { authConfig } from '../../config/auth.config';
import { AuditAction, AuditStatus, UserStatus } from '../../generated/prisma/client';
import { AuditLogService } from '../audit-log/audit-log.service';
import { UsersRepository } from '../users/users.repository';

import { PASSWORD_RESET_PAGE_PATH } from './auth.constants';
import { PasswordHasherService } from './password-hasher.service';
import { PasswordResetTokenRepository } from './password-reset-token.repository';
import { SessionService } from './session.service';
import { TokenService } from './token.service';

/**
 * Link đặt mật khẩu dùng một lần (khi tạo user hoặc admin reset). Admin chuyển link cho
 * người dùng; không ai ngoài người dùng biết mật khẩu. Hệ thống chưa có SMTP (docs §1.5).
 */
@Injectable()
export class PasswordResetService {
  constructor(
    private readonly tokens: TokenService,
    private readonly resetTokens: PasswordResetTokenRepository,
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasherService,
    private readonly sessions: SessionService,
    private readonly auditLog: AuditLogService,
    @Inject(authConfig.KEY) private readonly auth: ConfigType<typeof authConfig>,
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
  ) {}

  async issue(userId: string, createdById: string): Promise<PasswordSetupLink> {
    const token = this.tokens.generatePasswordResetToken();
    const expiresAt = new Date(Date.now() + this.auth.passwordResetTtlSeconds * 1000);
    await this.resetTokens.replaceActiveToken({
      userId,
      tokenHash: this.tokens.hashPasswordResetToken(token),
      expiresAt,
      createdById,
    });
    const url = new URL(PASSWORD_RESET_PAGE_PATH, this.app.frontendUrl);
    url.hash = `token=${token}`;
    return { url: url.toString(), expiresAt: expiresAt.toISOString() };
  }

  async confirm(token: string, newPassword: string, meta: RequestMeta): Promise<void> {
    const stored = await this.resetTokens.findByHash(this.tokens.hashPasswordResetToken(token));
    const now = new Date();
    if (!stored || stored.usedAt || stored.expiresAt <= now) {
      throw new DomainException(ErrorCode.PASSWORD_RESET_TOKEN_INVALID);
    }
    const user = await this.users.findByIdWithRole(stored.userId);
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new DomainException(ErrorCode.PASSWORD_RESET_TOKEN_INVALID);
    }
    if (!(await this.resetTokens.consume(stored.id, now))) {
      throw new DomainException(ErrorCode.PASSWORD_RESET_TOKEN_INVALID);
    }

    await this.users.updatePassword(user.id, await this.passwordHasher.hash(newPassword));
    await this.sessions.revokeAllForUser(user.id);
    await this.auditLog.record({
      action: AuditAction.PASSWORD_CHANGED,
      status: AuditStatus.SUCCESS,
      actor: { type: 'USER', id: user.id, username: user.username },
      target: { type: 'USER', id: user.id },
      requestMeta: meta,
      metadata: { method: 'RESET_LINK' },
    });
  }
}
