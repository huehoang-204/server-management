import { Injectable } from '@nestjs/common';
import { type CurrentUser, ErrorCode } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';
import { type RequestMeta } from '../../common/types/request-meta.type';
import { AuditAction, AuditStatus, UserStatus } from '../../generated/prisma/client';
import { AuditLogService } from '../audit-log/audit-log.service';
import { type AuditActor } from '../audit-log/audit-log.types';
import { PermissionCacheService } from '../permissions/permission-cache.service';
import { toCurrentUser } from '../users/current-user.mapper';
import { type UserWithRole, UsersRepository } from '../users/users.repository';

import { type ChangePasswordDto } from './dto/change-password.dto';
import { type LoginDto } from './dto/login.dto';
import { PasswordHasherService } from './password-hasher.service';
import { type IssuedSession, SessionService } from './session.service';

const USER_TARGET = 'USER';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasherService,
    private readonly sessions: SessionService,
    private readonly auditLog: AuditLogService,
    private readonly permissionCache: PermissionCacheService,
  ) {}

  async login(credentials: LoginDto, meta: RequestMeta): Promise<IssuedSession> {
    const user = await this.users.findByUsernameWithRole(credentials.username);
    if (!user) {
      await this.passwordHasher.verifyAgainstDummy(credentials.password);
      await this.recordLoginFailure(credentials.username, null, 'UNKNOWN_USERNAME', meta);
      throw new DomainException(ErrorCode.INVALID_CREDENTIALS);
    }

    const passwordMatches = await this.passwordHasher.verify(
      user.passwordHash,
      credentials.password,
    );
    if (!passwordMatches) {
      await this.recordLoginFailure(user.username, user, 'WRONG_PASSWORD', meta);
      throw new DomainException(ErrorCode.INVALID_CREDENTIALS);
    }

    // Chỉ tiết lộ trạng thái tài khoản khi mật khẩu đã đúng.
    if (user.status !== UserStatus.ACTIVE) {
      await this.recordLoginFailure(user.username, user, `ACCOUNT_${user.status}`, meta);
      throw new DomainException(ErrorCode.ACCOUNT_DISABLED);
    }

    const loggedInUser = await this.users.recordLogin(user.id, new Date());
    const issued = await this.sessions.start(loggedInUser, meta);
    await this.auditLog.record({
      action: AuditAction.LOGIN,
      status: AuditStatus.SUCCESS,
      actor: this.userActor(user),
      target: { type: USER_TARGET, id: user.id },
      requestMeta: meta,
    });
    return issued;
  }

  async refresh(presentedToken: string | undefined, meta: RequestMeta): Promise<IssuedSession> {
    if (!presentedToken) throw new DomainException(ErrorCode.UNAUTHORIZED);

    const result = await this.sessions.rotate(presentedToken, meta);
    switch (result.outcome) {
      case 'rotated':
        return result.issued;
      case 'account-inactive':
        throw new DomainException(ErrorCode.ACCOUNT_DISABLED);
      case 'reuse-detected':
        await this.auditLog.record({
          action: AuditAction.LOGIN,
          status: AuditStatus.DENIED,
          actor: { type: 'ANONYMOUS' },
          target: { type: USER_TARGET, id: result.userId },
          requestMeta: meta,
          metadata: { reason: 'REFRESH_TOKEN_REUSE', familyId: result.familyId },
        });
        throw new DomainException(ErrorCode.UNAUTHORIZED);
      case 'invalid':
        throw new DomainException(ErrorCode.UNAUTHORIZED);
    }
  }

  async logout(presentedToken: string | undefined, meta: RequestMeta): Promise<void> {
    if (!presentedToken) return;
    const userId = await this.sessions.revoke(presentedToken);
    if (!userId) return;
    const user = await this.users.findByIdWithRole(userId);
    await this.auditLog.record({
      action: AuditAction.LOGOUT,
      status: AuditStatus.SUCCESS,
      actor: user ? this.userActor(user) : { type: 'ANONYMOUS' },
      target: { type: USER_TARGET, id: userId },
      requestMeta: meta,
    });
  }

  async getCurrentUser(userId: string): Promise<CurrentUser> {
    const user = await this.users.findByIdWithRole(userId);
    if (!user) throw new DomainException(ErrorCode.UNAUTHORIZED);
    return toCurrentUser(user, await this.permissionCache.listForRole(user.roleId));
  }

  /** Đổi mật khẩu → thu hồi mọi phiên cũ (kể cả thiết bị khác) và cấp phiên mới. */
  async changePassword(
    userId: string,
    request: ChangePasswordDto,
    meta: RequestMeta,
  ): Promise<IssuedSession> {
    const user = await this.users.findByIdWithRole(userId);
    if (!user) throw new DomainException(ErrorCode.UNAUTHORIZED);

    const actor = this.userActor(user);
    const currentMatches = await this.passwordHasher.verify(
      user.passwordHash,
      request.currentPassword,
    );
    if (!currentMatches) {
      await this.auditLog.record({
        action: AuditAction.PASSWORD_CHANGED,
        status: AuditStatus.FAILURE,
        actor,
        target: { type: USER_TARGET, id: user.id },
        requestMeta: meta,
        metadata: { reason: 'WRONG_CURRENT_PASSWORD' },
      });
      throw new DomainException(ErrorCode.INVALID_CURRENT_PASSWORD);
    }
    if (request.currentPassword === request.newPassword) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        'Mật khẩu mới phải khác mật khẩu hiện tại',
        [{ field: 'newPassword', message: 'Mật khẩu mới phải khác mật khẩu hiện tại' }],
      );
    }

    const updatedUser = await this.users.updatePassword(
      user.id,
      await this.passwordHasher.hash(request.newPassword),
    );
    await this.sessions.revokeAllForUser(user.id);
    const issued = await this.sessions.start(updatedUser, meta);
    await this.auditLog.record({
      action: AuditAction.PASSWORD_CHANGED,
      status: AuditStatus.SUCCESS,
      actor,
      target: { type: USER_TARGET, id: user.id },
      requestMeta: meta,
    });
    return issued;
  }

  private userActor(user: UserWithRole): AuditActor {
    return { type: 'USER', id: user.id, username: user.username };
  }

  private recordLoginFailure(
    attemptedUsername: string,
    user: UserWithRole | null,
    reason: string,
    meta: RequestMeta,
  ): Promise<void> {
    return this.auditLog.record({
      action: AuditAction.LOGIN_FAILED,
      status: AuditStatus.FAILURE,
      actor: user ? this.userActor(user) : { type: 'ANONYMOUS', attemptedUsername },
      target: user ? { type: USER_TARGET, id: user.id } : undefined,
      requestMeta: meta,
      metadata: { reason },
    });
  }
}
