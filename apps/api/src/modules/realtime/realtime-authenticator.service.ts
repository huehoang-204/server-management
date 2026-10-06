import { Injectable } from '@nestjs/common';
import { type PermissionCode } from '@sms/shared-types';

import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { UserStatus } from '../../generated/prisma/client';
import { TokenService } from '../auth/token.service';
import { PermissionCacheService } from '../permissions/permission-cache.service';
import { toAuthenticatedUser } from '../users/current-user.mapper';
import { UsersRepository } from '../users/users.repository';

export interface RealtimeIdentity {
  user: AuthenticatedUser;
  permissions: ReadonlySet<PermissionCode>;
  tokenExpiresAt: Date;
}

export class RealtimeAuthError extends Error {}

/** Cùng luật với JwtAuthGuard: token hợp lệ, user ACTIVE, không đang bị buộc đổi mật khẩu. */
@Injectable()
export class RealtimeAuthenticator {
  constructor(
    private readonly tokens: TokenService,
    private readonly users: UsersRepository,
    private readonly permissionCache: PermissionCacheService,
  ) {}

  async authenticate(token: unknown): Promise<RealtimeIdentity> {
    if (typeof token !== 'string' || token.length === 0)
      throw new RealtimeAuthError('Thiếu access token');
    const verification = await this.tokens.verifyAccessToken(token);
    if (!verification.valid) throw new RealtimeAuthError(`Token ${verification.reason}`);

    const user = await this.users.findByIdWithRole(verification.payload.sub);
    if (!user || user.status !== UserStatus.ACTIVE || user.mustChangePassword) {
      throw new RealtimeAuthError('Tài khoản không được phép');
    }
    return {
      user: toAuthenticatedUser(user),
      permissions: await this.permissionCache.getForRole(user.roleId),
      tokenExpiresAt: verification.expiresAt,
    };
  }
}
