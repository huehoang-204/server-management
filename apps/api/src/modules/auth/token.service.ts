import { createHmac, randomBytes } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { JwtService, TokenExpiredError } from '@nestjs/jwt';

import { authConfig } from '../../config/auth.config';

import { PASSWORD_RESET_TOKEN_BYTES, REFRESH_TOKEN_BYTES } from './auth.constants';

export interface AccessTokenPayload {
  sub: string;
  username: string;
}

export interface IssuedAccessToken {
  token: string;
  expiresIn: number;
}

export type AccessTokenVerification =
  | { valid: true; payload: AccessTokenPayload; expiresAt: Date }
  | { valid: false; reason: 'expired' | 'invalid' };

/** Chỉ lo phần mật mã: ký/kiểm JWT, sinh và băm refresh token. Không chạm DB. */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(authConfig.KEY) private readonly config: ConfigType<typeof authConfig>,
  ) {}

  async issueAccessToken(payload: AccessTokenPayload): Promise<IssuedAccessToken> {
    const token = await this.jwtService.signAsync(payload, {
      secret: this.config.accessTokenSecret,
      expiresIn: this.config.accessTokenTtlSeconds,
      issuer: this.config.issuer,
      audience: this.config.audience,
      algorithm: 'HS256',
    });
    return { token, expiresIn: this.config.accessTokenTtlSeconds };
  }

  async verifyAccessToken(token: string): Promise<AccessTokenVerification> {
    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload & { exp?: number }>(
        token,
        {
          secret: this.config.accessTokenSecret,
          issuer: this.config.issuer,
          audience: this.config.audience,
          algorithms: ['HS256'],
        },
      );
      if (typeof payload.sub !== 'string' || typeof payload.username !== 'string') {
        return { valid: false, reason: 'invalid' };
      }
      return {
        valid: true,
        payload: { sub: payload.sub, username: payload.username },
        expiresAt: new Date((payload.exp ?? 0) * 1000),
      };
    } catch (error) {
      return { valid: false, reason: error instanceof TokenExpiredError ? 'expired' : 'invalid' };
    }
  }

  generateRefreshToken(): string {
    return randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
  }

  /** HMAC thay vì hash thuần: lộ bảng RefreshToken cũng không tự kiểm được token. */
  hashRefreshToken(refreshToken: string): string {
    return createHmac('sha256', this.config.refreshTokenSecret).update(refreshToken).digest('hex');
  }

  /** Token mở (opaque) cho link đặt mật khẩu. */
  generatePasswordResetToken(): string {
    return randomBytes(PASSWORD_RESET_TOKEN_BYTES).toString('base64url');
  }

  /** Tách miền với refresh token để một giá trị băm không dùng chéo được giữa hai loại. */
  hashPasswordResetToken(resetToken: string): string {
    return createHmac('sha256', this.config.refreshTokenSecret)
      .update(`password-reset:${resetToken}`)
      .digest('hex');
  }

  refreshTokenExpiresAt(from: Date): Date {
    return new Date(from.getTime() + this.config.refreshTokenTtlSeconds * 1000);
  }
}
