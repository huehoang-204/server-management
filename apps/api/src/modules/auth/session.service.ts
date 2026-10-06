import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import { type AuthSession } from '@sms/shared-types';

import { type RequestMeta } from '../../common/types/request-meta.type';
import { UserStatus } from '../../generated/prisma/client';
import { PermissionCacheService } from '../permissions/permission-cache.service';
import { toCurrentUser } from '../users/current-user.mapper';
import { type UserWithRole, UsersRepository } from '../users/users.repository';

import { REFRESH_TOKEN_REUSE_GRACE_MS } from './auth.constants';
import { RefreshTokenRepository } from './refresh-token.repository';
import { TokenService } from './token.service';

export interface IssuedSession {
  session: AuthSession;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

export type RotationResult =
  | { outcome: 'rotated'; issued: IssuedSession; user: UserWithRole }
  | { outcome: 'invalid' }
  | { outcome: 'reuse-detected'; userId: string; familyId: string }
  | { outcome: 'account-inactive'; user: UserWithRole };

class RotationRaceLostError extends Error {}

/**
 * Vòng đời phiên đăng nhập: phát access token + refresh token, xoay vòng refresh token
 * (rotation + phát hiện dùng lại), thu hồi. Không ghi audit — AuthService quyết định.
 */
@Injectable()
export class SessionService {
  constructor(
    private readonly tokens: TokenService,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly users: UsersRepository,
    private readonly permissionCache: PermissionCacheService,
  ) {}

  async start(user: UserWithRole, meta: RequestMeta): Promise<IssuedSession> {
    const now = new Date();
    const refreshToken = this.tokens.generateRefreshToken();
    const refreshTokenExpiresAt = this.tokens.refreshTokenExpiresAt(now);
    await this.refreshTokens.create({
      userId: user.id,
      tokenHash: this.tokens.hashRefreshToken(refreshToken),
      familyId: randomUUID(),
      expiresAt: refreshTokenExpiresAt,
      ...meta,
    });
    return { session: await this.buildSession(user), refreshToken, refreshTokenExpiresAt };
  }

  async rotate(presentedToken: string, meta: RequestMeta): Promise<RotationResult> {
    const now = new Date();
    const stored = await this.refreshTokens.findByHash(
      this.tokens.hashRefreshToken(presentedToken),
    );
    if (!stored) return { outcome: 'invalid' };

    if (stored.revokedAt) {
      // Bị thu hồi do logout / đổi mật khẩu / family bị huỷ (không phải do xoay) → chỉ là token hết hiệu lực.
      if (stored.replacedById === null) return { outcome: 'invalid' };
      const rotatedRecently =
        now.getTime() - stored.revokedAt.getTime() < REFRESH_TOKEN_REUSE_GRACE_MS;
      if (rotatedRecently) return { outcome: 'invalid' };
      await this.refreshTokens.revokeFamily(stored.familyId, now);
      return { outcome: 'reuse-detected', userId: stored.userId, familyId: stored.familyId };
    }

    if (stored.expiresAt <= now) return { outcome: 'invalid' };

    const user = await this.users.findByIdWithRole(stored.userId);
    if (!user) return { outcome: 'invalid' };
    if (user.status !== UserStatus.ACTIVE) {
      await this.refreshTokens.revokeFamily(stored.familyId, now);
      return { outcome: 'account-inactive', user };
    }

    const refreshToken = this.tokens.generateRefreshToken();
    const refreshTokenExpiresAt = this.tokens.refreshTokenExpiresAt(now);
    try {
      await this.refreshTokens.runInTransaction(async (tx) => {
        const replacement = await this.refreshTokens.create(
          {
            userId: user.id,
            tokenHash: this.tokens.hashRefreshToken(refreshToken),
            familyId: stored.familyId,
            expiresAt: refreshTokenExpiresAt,
            ...meta,
          },
          tx,
        );
        const rotated = await this.refreshTokens.markRotated(stored.id, replacement.id, now, tx);
        if (!rotated) throw new RotationRaceLostError();
      });
    } catch (error) {
      if (error instanceof RotationRaceLostError) return { outcome: 'invalid' };
      throw error;
    }

    const session = await this.buildSession(user);
    return { outcome: 'rotated', issued: { session, refreshToken, refreshTokenExpiresAt }, user };
  }

  /** Thu hồi family của token đang dùng. Trả về userId nếu token hợp lệ để ghi audit. */
  async revoke(presentedToken: string): Promise<string | null> {
    const stored = await this.refreshTokens.findByHash(
      this.tokens.hashRefreshToken(presentedToken),
    );
    if (!stored) return null;
    await this.refreshTokens.revokeFamily(stored.familyId, new Date());
    return stored.userId;
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.refreshTokens.revokeAllForUser(userId, new Date());
  }

  private async buildSession(user: UserWithRole): Promise<AuthSession> {
    const accessToken = await this.tokens.issueAccessToken({
      sub: user.id,
      username: user.username,
    });
    return {
      accessToken: accessToken.token,
      expiresIn: accessToken.expiresIn,
      user: toCurrentUser(user, await this.permissionCache.listForRole(user.roleId)),
    };
  }
}
